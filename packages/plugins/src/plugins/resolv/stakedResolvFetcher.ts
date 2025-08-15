import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { STAKED_POSITIONS_CACHE_KEY, stakingHelperAddress } from './constant';
import { StakedResolvAppTokens } from './types';
import { getEvmClient } from '../../utils/clients';
import { stakingAbi, stakingHelperAbi } from './abis';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import { zeroBigInt } from '../../utils/misc/constants';

export default function getStakedResolvFetcher(
  networkId: EvmNetworkIdType,
  platformId: string
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const client = getEvmClient(networkId);

    const stakedPosition = await cache.getItem<StakedResolvAppTokens>(
      STAKED_POSITIONS_CACHE_KEY,
      {
        prefix: platformId,
        networkId,
      }
    );
    if (!stakedPosition) throw new Error('No staked position found');

    const [balancesRes, rewardRes] = await client.multicall({
      contracts: [
        {
          abi: stakingAbi,
          address: stakedPosition.appTokenAddress,
          functionName: 'balanceOf',
          args: [getAddress(owner)],
        },
        {
          abi: stakingHelperAbi,
          address: stakingHelperAddress,
          functionName: 'getPendingClaimableReward',
          args: [getAddress(owner), stakedPosition.rewardToken],
        },
      ],
    });
    if (!isSuccessful(balancesRes) || !isSuccessful(rewardRes)) return [];

    if (balancesRes.result === zeroBigInt && rewardRes.result === zeroBigInt)
      return [];

    const underlyingAddress = stakedPosition.underlyingAsset;
    // The exchange rate is 1:1, so we can use the balance of the underlying asset
    const stakedUnderlyingAmount = new BigNumber(balancesRes.toString());
    const rewardAmount = new BigNumber(rewardRes.toString());

    const registry = new ElementRegistry(networkId, platformId);
    const element = registry
      .addElementLiquidity({
        label: 'Staked',
      })
      .addLiquidity();

    element.addAsset({
      address: underlyingAddress,
      amount: stakedUnderlyingAmount.toString(),
    });

    element.addRewardAsset({
      address: stakedPosition.rewardToken,
      amount: rewardAmount.toString(),
    });

    return registry.getElements(cache);
  };

  return {
    id: `${platformId}-${networkId}-staked-positions`,
    executor,
    networkId,
  };
}
