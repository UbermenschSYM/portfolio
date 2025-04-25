import { Address } from 'viem';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getEvmClient } from '../../../utils/clients';
import { Cache } from '../../../Cache';

import {
  acceleratingDistributorAddress,
  cacheKey,
  PLATFORM_ID,
} from '../constants';
import { abi } from '../abi';

import { ElementRegistry } from '../../../utils/elementbuilder/ElementRegistry';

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

  const lpTokens = await cache.getItem<Address[]>(cacheKey.liquidityPools, {
    prefix: PLATFORM_ID,
    networkId,
  });

  if (!lpTokens || !lpTokens.length) return [];

  const [userBalancesAndRewardsOfsRes, rewardTokensRes] = await Promise.all([
    client.multicall({
      contracts: [
        ...lpTokens.map(
          (lpToken) =>
            ({
              address: acceleratingDistributorAddress,
              abi: [abi.getUserStake],
              functionName: abi.getUserStake.name,
              args: [lpToken, owner],
            } as const)
        ),
        ...lpTokens.map(
          (lpToken) =>
            ({
              address: acceleratingDistributorAddress,
              abi: [abi.getOutstandingRewards],
              functionName: abi.getOutstandingRewards.name,
              args: [lpToken, owner],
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
    lpTokens.length
  );
  const userPendingsRewardsRes = userBalancesAndRewardsOfsRes.slice(
    lpTokens.length,
    userBalancesAndRewardsOfsRes.length
  );

  const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

  for (let i = 0; i < lpTokens.length; i++) {
    if (
      !userBalancesOfsRes[i].result ||
      Number(userBalancesOfsRes[i].result) === 0
    )
      continue;
    const lpToken = lpTokens[i];
    const element = elementRegistry.addElementLiquidity({
      label: 'Farming',
      tags: ['Farming'],
    });

    const farming = element.addLiquidity();

    farming.addAsset({
      address: lpToken,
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
