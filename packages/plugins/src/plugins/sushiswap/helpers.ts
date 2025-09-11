import request, { gql } from 'graphql-request';
import BigNumber from 'bignumber.js';
import { Address, MulticallResponse, PublicClient, zeroAddress } from 'viem';
import {
  EvmNetworkIdType,
  TokenPriceUnderlying,
} from '@sonarwatch/portfolio-core';
import axios from 'axios';
import { FarmingPool, SushiTokenPriceMap, TheGraphSushiV3Pair } from './types';
import { UniV2Pair } from '../uniswap-v2/types';
import {
  DEFAULT_DECIMALS,
  PLATFORM_ID,
  SUSHISWAP_TOKEN_LIST_URL,
  SUSHISWAP_TOKEN_PRICE_LIST_URL,
} from './constants';
import { farmingAbi, farmingAbiV1, pairAbi } from './abis';
import { Cache } from '../../Cache';
import { isSuccessful } from '../../utils/octav/isSuccessful';

export const SUSHISWAP_TOKEN_PRICES_KEY = 'sushiswap-token-prices';

function sushiV3PairToUniV2(pair: TheGraphSushiV3Pair): UniV2Pair {
  return {
    id: pair.id,
    reserve0: new BigNumber(pair.token0.totalSupply).div(10 ** 18).toString(),
    reserve1: pair.token1.totalSupply,
    token0: {
      id: pair.token0.id,
      decimals: pair.token0.decimals,
    },
    token1: {
      id: pair.token1.id,
      decimals: pair.token1.decimals,
    },
    totalSupply: pair.liquidity,
  };
}

export async function getV3PairsAddresses(url: string, length = 300) {
  const query = gql`
    {
      pools(
        orderBy: totalValueLockedUSD
        first: ${length}
        orderDirection: desc
        where: { volumeUSD_not: "0", liquidity_not: "0"  }
      ) {
        id
        token0Price
        token1Price
        liquidity
        token0 {
          id
          totalSupply
          decimals
        }
        token1 {
          id
          totalSupply
          decimals
        }
      }
    }
  `;
  const res = await request<{ pools: TheGraphSushiV3Pair[] }>(url, query);
  const pools = res.pools as TheGraphSushiV3Pair[];
  if (!pools || !pools.length) return [];

  return pools.map((p) => sushiV3PairToUniV2(p));
}

export async function getSushiswapTokens(
  networkId: EvmNetworkIdType
): Promise<Address[]> {
  const { data: tokenList } = await axios.get<{ address: string }[]>(
    `${SUSHISWAP_TOKEN_LIST_URL}${networkId}.json`
  );
  return [
    ...new Set(
      tokenList.map((token) => token.address.toLowerCase() as Address)
    ),
  ];
}

export async function getV1Pools(
  client: PublicClient,
  masterChefAddress: Address
): Promise<FarmingPool[]> {
  const poolLength = await client.readContract({
    address: masterChefAddress,
    abi: farmingAbiV1,
    functionName: 'poolLength',
  });

  const indices = Array.from({ length: Number(poolLength) }, (_, i) => i);

  const poolInfosRes = await client.multicall({
    contracts: indices.map(
      (idx) =>
        ({
          address: masterChefAddress,
          abi: farmingAbiV1,
          functionName: 'poolInfo',
          args: [BigInt(idx)],
        } as const)
    ),
  });

  return poolInfosRes
    .map((poolInfo, idx) => {
      if (!isSuccessful(poolInfo)) return null;

      return {
        pid: idx,
        masterChefAddress,
        lpToken: poolInfo.result[0],
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);
}

export async function getV2Pools(
  client: PublicClient,
  masterChefAddress: Address
): Promise<FarmingPool[]> {
  const poolLength = await client.readContract({
    address: masterChefAddress,
    abi: farmingAbi,
    functionName: 'poolLength',
  });

  const indices = Array.from({ length: Number(poolLength) }, (_, i) => i);

  const calls = indices.flatMap((idx) => [
    {
      address: masterChefAddress,
      abi: farmingAbi,
      functionName: 'lpToken',
      args: [BigInt(idx)],
    },
    {
      address: masterChefAddress,
      abi: farmingAbi,
      functionName: 'rewarder',
      args: [BigInt(idx)],
    },
  ]);

  const v2poolsRes = await client.multicall({
    contracts: calls,
  });

  return indices
    .map((idx) => {
      const baseIndex = idx * 2;
      const [lpToken, rewarder] = [
        v2poolsRes[baseIndex],
        v2poolsRes[baseIndex + 1],
      ];
      if (!isSuccessful(lpToken) || !isSuccessful(rewarder)) return null;

      return {
        pid: idx,
        masterChefAddress,
        lpToken: lpToken.result as Address,
        ...(rewarder.result.toString() !== zeroAddress && {
          rewarder: rewarder.result as Address,
        }),
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);
}

export async function getTokenPrices(
  chainId: number
): Promise<Record<string, number>> {
  const { data } = await axios.get<SushiTokenPriceMap>(
    `${SUSHISWAP_TOKEN_PRICE_LIST_URL}${chainId}`
  );
  return data;
}

export async function getLpTokenPrice(
  client: PublicClient,
  pairAddress: Address,
  networkId: EvmNetworkIdType,
  cache: Cache,
  sushiswapTokenPrices: Record<string, number>
) {
  // Get pair information
  const pairResults = await client.multicall({
    contracts: [
      {
        address: pairAddress,
        abi: pairAbi,
        functionName: 'token0',
      },
      {
        address: pairAddress,
        abi: pairAbi,
        functionName: 'token1',
      },
      {
        address: pairAddress,
        abi: pairAbi,
        functionName: 'getReserves',
      },
      {
        address: pairAddress,
        abi: pairAbi,
        functionName: 'totalSupply',
      },
    ],
  });

  const [token0Result, token1Result, reservesResult, supplyResult] =
    pairResults as [
      MulticallResponse<Address>,
      MulticallResponse<Address>,
      MulticallResponse<[bigint, bigint, number]>,
      MulticallResponse<bigint>
    ];

  if (
    token0Result.status !== 'success' ||
    token1Result.status !== 'success' ||
    reservesResult.status !== 'success' ||
    supplyResult.status !== 'success'
  ) {
    return null;
  }

  const underlyingsTokens = [
    [token0Result.result, reservesResult.result[0].toString()],
    [token1Result.result, reservesResult.result[1].toString()],
  ] as const;

  const underlyings: TokenPriceUnderlying[] = [];
  let tvl = new BigNumber(0);

  for (const [address, amount] of underlyingsTokens) {
    let tokenPrice = await cache.getTokenPrice(address, networkId);

    if (!tokenPrice) {
      const price = sushiswapTokenPrices[address];
      if (!price) {
        return null;
      }
      tokenPrice = {
        address,
        networkId,
        platformId: PLATFORM_ID,
        price,
        decimals: DEFAULT_DECIMALS,
        timestamp: Date.now(),
        sources: [
          {
            id: 'sushiswap',
            weight: 1,
            address,
            networkId,
            platformId: PLATFORM_ID,
            decimals: DEFAULT_DECIMALS,
            price,
            timestamp: Date.now(),
          },
        ],
      };
    }

    tvl = tvl.plus(new BigNumber(amount).times(tokenPrice.price));
    underlyings.push({
      networkId,
      address,
      decimals: tokenPrice.decimals,
      price: tokenPrice.price,
      amountPerLp: new BigNumber(amount)
        .div(supplyResult.result.toString())
        .toNumber(),
    });
  }

  if (underlyings.length === underlyingsTokens.length) {
    return {
      price: tvl.div(supplyResult.result.toString()).toNumber(),
      underlyings,
    };
  }

  return null;
}
