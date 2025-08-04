import axios from 'axios';
import { Address, PublicClient } from 'viem';
import {
  formatEvmAddress,
  LogManager,
  NetworkIdType,
} from '@sonarwatch/portfolio-core';

import BigNumber from 'bignumber.js';
import {
  DEPRECATED_SILO_ID,
  MISSING_TOKEN_PRICE_ADDRESSES,
  SUBGRAPH_NETWORK_ID_MAP,
} from '../constants';
import {
  AssetsWithStateResult,
  SiloPoolV1,
  SiloVaultsResponseV1,
} from '../types';
import { conversionRateAbi, poolAbi } from '../abis';
import { CONVERSION_RATE_DIVISOR } from '../../spark/constants';
import { mapToSuccess } from '../../../utils/octav/mapToSuccess';

const subgraphQueryV1 = {
  query: `{
      silos(where: {id_not: "${DEPRECATED_SILO_ID}"}) {
        id
        totalValueLockedUSD
        totalBorrowBalanceUSD
        totalDepositBalanceUSD
        market {
          dToken { id }
          spToken { id }
          sToken { id }
        }
      }
      tokens { id }
    }`,
  variables: {},
};

/**
 * Fetches vault and reward addresses from Silo subgraphs.
 * @returns An object containing unique vault addresses and reward vault addresses.
 */
export const fetchSubgraphVaultsDataV1 = async (
  networkId: NetworkIdType
): Promise<{
  vaults: Address[];
  rewardVaults: Address[];
}> => {
  const subgraphUrls = SUBGRAPH_NETWORK_ID_MAP.get(networkId);

  if (!subgraphUrls) throw new Error(`No subgraph urls found for ${networkId}`);

  const data = await Promise.all(subgraphUrls.map((url) => fetchVaults(url)));

  const uniqueVaults = [...new Set(...data.map((d) => d.vaults))] as Address[];

  const uniqueRewardVaults = [
    ...new Set(...data.map((d) => d.rewardVaults)),
  ] as Address[];

  return { vaults: uniqueVaults, rewardVaults: uniqueRewardVaults };
};

const fetchVaults = async (endpoint: string) => {
  try {
    const { data: response } = await axios.post<{ data: SiloVaultsResponseV1 }>(
      endpoint,
      subgraphQueryV1,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env['SUBGRAPH_API_KEY']}`,
        },
      }
    );

    const vaults = response.data.silos
      .filter(
        (silo) =>
          Number(silo.totalValueLockedUSD) > 0 ||
          Number(silo.totalBorrowBalanceUSD) > 0 ||
          Number(silo.totalDepositBalanceUSD) > 0
      )
      .map((silo) => formatEvmAddress(silo.id));

    const siloRewardAddresses = response.data.silos.flatMap((silo) =>
      silo.market.flatMap((market) => [
        formatEvmAddress(market.dToken.id),
        formatEvmAddress(market.spToken.id),
        formatEvmAddress(market.sToken.id),
      ])
    );
    const tokenAddresses = response.data.tokens.map((token) =>
      formatEvmAddress(token.id)
    );
    const rewardVaults = [...siloRewardAddresses, ...tokenAddresses];

    return { vaults, rewardVaults };
  } catch (error) {
    LogManager.getLogger().error(
      {
        fn: 'silo::helper::fetchVaults',
        endpoint,
        error,
      },
      `Error fetching from ${endpoint}: ${error}`
    );
    return { vaults: [], rewardVaults: [] };
  }
};

/**
 * Processes the results from the 'getAssetsWithState' multicall to create initial SiloPool objects.
 * @param assetsWithStatesRes - The raw results from the multicall.
 * @param vaults - The array of vault addresses corresponding to the results.
 * @returns An array of initial SiloPool objects.
 */
export const processAssetsWithState = (
  assetsWithStatesRes: AssetsWithStateResult[],
  vaults: Address[]
): SiloPoolV1[] => {
  const pools: SiloPoolV1[] = [];

  assetsWithStatesRes.forEach((result, i) => {
    if (!result) return; // Skip if the result was an error

    const [, assetsStorages] = result;
    const vault = vaults[i];

    assetsStorages.forEach((storage) => {
      const { collateralToken, collateralOnlyToken, debtToken } = storage;
      // Add lend pool
      pools.push({
        address: collateralToken,
        vault,
        category: 'lend',
        asset: '',
      });
      // Add lend-only pool
      pools.push({
        address: collateralOnlyToken,
        vault,
        category: 'lend',
        asset: '',
      });
      // Add borrow pool
      pools.push({
        address: debtToken,
        vault,
        category: 'borrow',
        asset: '',
      });
    });
  });
  return pools;
};

/**
 * Fetches asset details (address, conversion rate, underlying asset) for Silo pools using multicall.
 * @param client - The Viem PublicClient.
 * @param initialPools - The array of SiloPool objects created by processAssetsWithState.
 * @returns An array of SiloPool objects updated with asset details and deduplicated.
 */
export const fetchAndUpdatePoolDetails = async (
  client: PublicClient,
  initialPools: SiloPoolV1[]
): Promise<SiloPoolV1[]> => {
  const contracts = [
    // Get assets for all pools
    ...initialPools.map(
      (pool) =>
        ({
          address: pool.address,
          abi: poolAbi,
          functionName: 'asset',
        } as const)
    ),
    // Get conversion rates for missing tokens
    ...MISSING_TOKEN_PRICE_ADDRESSES.map(
      (address) =>
        ({
          address,
          abi: conversionRateAbi,
          functionName: 'convertToAssets',
          args: [BigInt(CONVERSION_RATE_DIVISOR)] as const,
        } as const)
    ),
    // Get underlying assets for missing tokens
    ...MISSING_TOKEN_PRICE_ADDRESSES.map(
      (address) =>
        ({
          address,
          abi: conversionRateAbi,
          functionName: 'asset',
        } as const)
    ),
  ];

  const results = await client.multicall({ contracts });

  // Split results
  const poolsCount = initialPools.length;
  const missingTokensCount = MISSING_TOKEN_PRICE_ADDRESSES.length;

  const [poolAssetResults, conversionRateResults, underlyingAssetResults] = [
    results.slice(0, poolsCount),
    results.slice(poolsCount, poolsCount + missingTokensCount),
    results.slice(poolsCount + missingTokensCount),
  ];

  // Update pools with asset addresses
  const poolsWithAssets = [...initialPools];
  const successfulPoolAssetResults = mapToSuccess(poolAssetResults);
  successfulPoolAssetResults.forEach((result, i) => {
    poolsWithAssets[i].asset = result as Address;
  });

  // Deduplicate pools based on vault and asset combinations
  const uniquePools = poolsWithAssets.filter(
    (pool, index, self) =>
      self.findIndex(
        (p) => p.vault === pool.vault && p.asset === pool.asset
      ) === index
  );

  // Update unique pools with conversion rates and underlying assets for missing tokens
  uniquePools.forEach((pool) => {
    const missingTokenIndex = MISSING_TOKEN_PRICE_ADDRESSES.indexOf(
      pool.asset as Address
    );
    if (missingTokenIndex === -1) return;

    const conversionRes = conversionRateResults[missingTokenIndex];
    const underlyingRes = underlyingAssetResults[missingTokenIndex];

    if (conversionRes?.status === 'success') {
      const updatedPool = {
        ...pool,
        conversionRate: new BigNumber(conversionRes.result.toString()).div(
          CONVERSION_RATE_DIVISOR
        ),
      };
      Object.assign(pool, updatedPool);
    }
    if (underlyingRes?.status === 'success') {
      const updatedPool = {
        ...pool,
        underlyingAsset: underlyingRes.result as Address,
      };
      Object.assign(pool, updatedPool);
    }
  });

  return uniquePools;
};
