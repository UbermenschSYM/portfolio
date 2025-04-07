import { Address } from 'viem';

import { getEvmClient } from '../../../utils/clients';
import { Cache } from '../../../Cache';

import {
  acceleratingDistributorAddress,
  cacheKey,
  platformId,
} from '../constants';
import { abi } from '../abi';

import { ElementRegistry } from '../../../utils/elementbuilder/ElementRegistry';
import { LiquidityPoolInfos } from '../types';
import { chain } from '../../eigenlayer/constants';

/**
 * Returns the farming positions for a given owner
 * @param owner - The address of the owner
 * @param cache - The cache instance
 * @returns The farming positions
 */
export const getFarmingPositions = async (owner: Address, cache: Cache) => {
  const client = getEvmClient(chain);

  const liquidityPoolInfos = await cache.getItem<LiquidityPoolInfos[]>(
    cacheKey.liquidityPools,
    {
      prefix: platformId,
      networkId: chain,
    }
  );

  if (!liquidityPoolInfos || !liquidityPoolInfos.length) return [];

  const [userBalancesOfsRes, userPendingsRewardsRes, rewardTokensRes] =
    await Promise.all([
      client.multicall({
        contracts: liquidityPoolInfos.map(
          (pool) =>
            ({
              address: acceleratingDistributorAddress,
              abi: [abi.getUserStake],
              functionName: abi.getUserStake.name,
              args: [pool.pool, owner],
            } as const)
        ),
      }),
      client.multicall({
        contracts: liquidityPoolInfos.map(
          (pool) =>
            ({
              address: acceleratingDistributorAddress,
              abi: [abi.getOutstandingRewards],
              functionName: abi.getOutstandingRewards.name,
              args: [pool.pool, owner],
            } as const)
        ),
      }),
      client.readContract({
        address: acceleratingDistributorAddress,
        abi: [abi.rewardToken],
        functionName: abi.rewardToken.name,
      }),
    ]);

  const elementRegistry = new ElementRegistry(chain, platformId);

  for (let i = 0; i < liquidityPoolInfos.length; i++) {
    if (
      !userBalancesOfsRes[i].result ||
      Number(userBalancesOfsRes[i].result) === 0
    )
      continue;
    const liquidityPoolInfo = liquidityPoolInfos[i];
    const { token } = liquidityPoolInfo;
    const element = elementRegistry.addElementLiquidity({
      label: 'Farming',
      tags: ['Farming'],
    });

    const farming = element.addLiquidity();

    farming.addAsset({
      address: token,
      amount: Number(userBalancesOfsRes[i].result),
    });

    if (userPendingsRewardsRes[i].result && rewardTokensRes) {
      farming.addRewardAsset({
        address: rewardTokensRes as Address,
        amount: Number(userPendingsRewardsRes[i].result),
      });
    }
  }

  return elementRegistry.getElements(cache);
};
