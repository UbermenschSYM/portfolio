import { Address, getAddress } from 'viem';
import request, { gql } from 'graphql-request';
import { TokenPriceSource } from '@sonarwatch/portfolio-core';
import { Cache } from '../../../Cache';
import { Job, JobExecutor } from '../../../Job';
import { getEvmClient } from '../../../utils/clients';

import {
  acrossSubgraphUrl,
  cacheKey,
  networkId,
  PLATFORM_ID,
} from '../constants';

import { LiquidityPool } from '../types';
import { decimalsErc20ABI } from '../../../utils/evm/erc20Abi';
import getSourceWeight from '../../../utils/misc/getSourceWeight';

const executor: JobExecutor = async (cache: Cache) => {
  const client = getEvmClient(networkId);

  // Get the input tokens of each liquidity pools
  const query = gql`
    query {
      pools(where: { type_in: [LIQUIDITY] }) {
        outputTokenPriceUSD
        outputToken {
          id
        }
        totalValueLockedUSD
      }
    }
  `;
  const res = await request<{ pools: LiquidityPool[] }>(
    acrossSubgraphUrl,
    query
  );

  const { pools } = res;
  if (!pools || !pools.length) return;

  const lpTokens: Address[] = pools.map((pool) =>
    getAddress(pool.outputToken.id)
  );

  const timestamp = Date.now();

  // Get decimals for all tokens
  const decimalsRes = await client.multicall({
    contracts: lpTokens.map((address) => ({
      abi: decimalsErc20ABI,
      address,
      functionName: 'decimals',
    })),
  });

  // Create sources only for tokens where we successfully got decimals
  const tokenPriceSources: TokenPriceSource[] = lpTokens
    .map((address, index) => {
      const decimals = decimalsRes[index].result;
      const price = Number(pools[index].outputTokenPriceUSD);
      const totalValueLockedUSD = Number(pools[index].totalValueLockedUSD);
      if (
        decimals === undefined ||
        price <= 0 ||
        totalValueLockedUSD <= 0 ||
        !Number.isFinite(price) ||
        !Number.isFinite(totalValueLockedUSD)
      )
        return undefined;

      return {
        id: `${PLATFORM_ID}-${address}`,
        address,
        networkId,
        platformId: PLATFORM_ID,
        decimals,
        price,
        timestamp,
        weight: getSourceWeight(totalValueLockedUSD),
      };
    })
    .filter((source) => source !== undefined) as TokenPriceSource[];

  // Cache the liquidity pools and token prices
  await Promise.all([
    cache.setItem(cacheKey.liquidityPools, lpTokens, {
      prefix: PLATFORM_ID,
      networkId,
    }),
    cache.setTokenPriceSources(tokenPriceSources),
  ]);
};

const job: Job = {
  id: `${PLATFORM_ID}-${networkId}-liquidity-pools`,
  executor,
  labels: ['normal'],
};

export default job;
