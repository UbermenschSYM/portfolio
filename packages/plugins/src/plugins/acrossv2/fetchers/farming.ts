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
import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';

/**
 * Returns the farming positions for a given owner
 * @param owner - The address of the owner
 * @param cache - The cache instance
 * @returns The farming positions
 */
export const getFarmingPositions = async (
  owner: Address,
  cache: Cache,
  networkId: EvmNetworkIdType
) => {
  const client = getEvmClient(networkId);

  const liquidityPoolInfos = await cache.getItem<LiquidityPoolInfos[]>(
    cacheKey.liquidityPools,
    {
      prefix: platformId,
      networkId,
    }
  );

  if (!liquidityPoolInfos || !liquidityPoolInfos.length) return [];

  const [userBalancesAndRewardsOfsRes, rewardTokensRes] = await Promise.all([
    client.multicall({
      contracts: [
        ...liquidityPoolInfos.map(
          (pool) =>
            ({
              address: acceleratingDistributorAddress,
              abi: [abi.getUserStake],
              functionName: abi.getUserStake.name,
              args: [pool.pool, owner],
            } as const)
        ),
        ...liquidityPoolInfos.map(
          (pool) =>
            ({
              address: acceleratingDistributorAddress,
              abi: [abi.getOutstandingRewards],
              functionName: abi.getOutstandingRewards.name,
              args: [pool.pool, owner],
            } as const)
        ),
      ],
    }),

    client.readContract({
      address: acceleratingDistributorAddress,
      abi: [abi.rewardToken],
      functionName: abi.rewardToken.name,
    }),
  ]);

  const userBalancesOfsRes = userBalancesAndRewardsOfsRes.slice(
    0,
    liquidityPoolInfos.length
  );
  const userPendingsRewardsRes = userBalancesAndRewardsOfsRes.slice(
    liquidityPoolInfos.length,
    userBalancesAndRewardsOfsRes.length
  );

  const elementRegistry = new ElementRegistry(networkId, platformId);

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
