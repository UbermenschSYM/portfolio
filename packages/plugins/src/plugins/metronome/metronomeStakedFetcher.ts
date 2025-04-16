import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { ContractFunctionConfig, getAddress, Address } from 'viem';
import { Cache } from '../../Cache';
import {
  PLATFORM_ID,
  METRONOME_STAKED_CONTRACT,
  METRONOME_STAKED_TOKEN,
  METRONOME_REWARDS_CONTRACT,
} from './constants';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { stakedAbi, rewardsAbi } from './abis';
import { getEvmClient } from '../../utils/clients';
import { zeroBigInt } from '../../utils/misc/constants';

export default function getMetronomeStakedFetcher(
  networkId: EvmNetworkIdType
): Fetcher {
  const client = getEvmClient(networkId);

  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    const ownerAddress = getAddress(owner);

    const calls: ContractFunctionConfig<
      typeof stakedAbi | typeof rewardsAbi
    >[] = [
      {
        address: METRONOME_STAKED_CONTRACT,
        abi: stakedAbi,
        functionName: 'locked',
        args: [ownerAddress],
      } as const,
      {
        address: METRONOME_REWARDS_CONTRACT,
        abi: rewardsAbi,
        functionName: 'claimableRewards',
        args: [ownerAddress],
      } as const,
    ];

    const [stakedResult, rewardsResult] = await client.multicall({
      contracts: calls,
    });

    if (
      stakedResult.status !== 'success' ||
      rewardsResult.status !== 'success'
    ) {
      return [];
    }

    const element = elementRegistry
      .addElementLiquidity({
        label: 'Staked',
      })
      .addLiquidity();

    element.addAsset({
      address: METRONOME_STAKED_TOKEN,
      amount: stakedResult.result.toString(),
    });

    // Process rewards
    const result = rewardsResult.result as readonly [
      readonly Address[],
      readonly bigint[]
    ];
    const [rewardTokens, claimableAmounts] = result;

    rewardTokens.forEach((rewardToken, index) => {
      const amount = claimableAmounts[index];
      if (amount > zeroBigInt) {
        element.addRewardAsset({
          address: rewardToken,
          amount: amount.toString(),
        });
      }
    });

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-staked`,
    networkId,
    executor,
  };
}
