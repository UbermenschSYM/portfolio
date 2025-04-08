import { Address, ContractFunctionConfig, getAddress } from 'viem';
import request, { gql } from 'graphql-request';
import { Cache } from '../../../Cache';
import { Job, JobExecutor } from '../../../Job';

import {
  acrossHubPoolV2,
  acrossSubgraphUrl,
  cacheKey,
  networkId,
  platformId,
} from '../constants';

import { LiquidityPool, LiquidityPoolInfos } from '../types';
import { getEvmClient } from '../../../utils/clients';

import { abi, pooledTokensAbi } from '../abi';

const executor: JobExecutor = async (cache: Cache) => {
  const client = getEvmClient(networkId);

  // Get the input tokens of each liquidity pools
  const query = gql`
    query {
      pools(where: { type_in: [LIQUIDITY] }) {
        inputToken {
          id
        }
      }
    }
  `;
  const res = await request<{ pools: LiquidityPool[] }>(
    acrossSubgraphUrl,
    query
  );

  const { pools } = res;
  if (!pools || !pools.length) return;

  const pooledTokensResult = await client.multicall({
    contracts: pools.map<ContractFunctionConfig<typeof pooledTokensAbi>>(
      (pool) => ({
        address: acrossHubPoolV2,
        abi: pooledTokensAbi,
        functionName: abi.pooledTokens.name,
        args: [getAddress(pool.inputToken.id)],
      })
    ),
  });

  const liquidityPoolInfos: LiquidityPoolInfos[] = pools.map((pool, i) => ({
    token: getAddress(pool.inputToken.id),
    pool: pooledTokensResult[i].result as Address,
  }));

  // Cache the liquidity pools
  await cache.setItem(cacheKey.liquidityPools, liquidityPoolInfos, {
    prefix: platformId,
    networkId,
  });
};

const job: Job = {
  id: `${platformId}-${networkId}-liquidity-pools`,
  executor,
  labels: ['normal'],
};

export default job;
