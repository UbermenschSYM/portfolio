import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getBalances } from '../../utils/evm/getBalances';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import {
  PLATFORM_ID,
  STAKED_POSITIONS_CACHE_KEY,
  stakingHelperAddress,
} from './constant';
import { StakedResolvAppTokens } from './types';
import { getEvmClient } from '../../utils/clients';
import { stakingHelperAbi } from './abis';

export default function getStakedResolvFetcher(
  networkId: EvmNetworkIdType,
  platformId: string
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const client = getEvmClient(networkId);

    const stakedPosition = await cache.getItem<StakedResolvAppTokens>(
      STAKED_POSITIONS_CACHE_KEY,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );
    if (!stakedPosition) throw new Error('No stakedposition found');

    const registry = new ElementRegistry(networkId, platformId);

    const [[balancesRes], rewardRes] = await Promise.all([
      getBalances(
        getAddress(owner),
        [stakedPosition.appTokenAddress],
        networkId
      ),
      client.readContract({
        abi: stakingHelperAbi,
        address: stakingHelperAddress,
        functionName: 'getPendingClaimableReward',
        args: [getAddress(owner), stakedPosition.rewardToken],
      }),
    ]);

    if (!balancesRes || !rewardRes) return [];

    const underlyingAddress = stakedPosition.underlyingAsset;
    // The exchange rate is 1:1, so we can use the balance of the underlying asset
    const stakedUnderlyingAmount = new BigNumber(balancesRes.toString());
    const rewardAmount = new BigNumber(rewardRes.toString());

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
    id: `${PLATFORM_ID}-${networkId}-staked-positions`,
    executor,
    networkId,
  };
}
