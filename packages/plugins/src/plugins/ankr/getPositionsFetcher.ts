import { getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { AnkrNetworkConfig } from './types';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { platformId } from './constants';
import {
  fetchAnkrStakedBalance,
  fetchStakedBalances,
  fetchV2StakedBalances,
} from './helpers';
import { Cache } from '../../Cache';
import { zeroBigInt } from '../../utils/misc/constants';

export function getPositionsFetcher(config: AnkrNetworkConfig): Fetcher {
  const {
    networkId,
    ethV2StakedContracts,
    ethStakedContracts,
    ankrStakedContract,
  } = config;

  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);
    const registry = new ElementRegistry(networkId, platformId);

    const [
      contractsWithBalances,
      claimableAETHRewardOf,
      [delegationResult, rewardsResult],
    ] = await Promise.all([
      fetchV2StakedBalances(ethV2StakedContracts, ownerAddress, networkId),
      fetchStakedBalances(ethStakedContracts, ownerAddress, networkId),
      fetchAnkrStakedBalance(ankrStakedContract, ownerAddress, networkId),
    ]);

    for (const { contract, balance } of contractsWithBalances) {
      if (!balance) continue;
      registry
        .addElementMultiple({
          label: 'Staked',
          name: contract.tokenName,
          tags: ['Staked'],
        })
        .addAsset({
          address: contract.token,
          amount: balance.toString(),
        });
    }

    if (claimableAETHRewardOf !== zeroBigInt) {
      registry
        .addElementMultiple({
          label: 'Staked',
          name: ethStakedContracts.tokenName,
          tags: ['Staked'],
        })
        .addAsset({
          address: ethStakedContracts.token,
          amount: claimableAETHRewardOf.toString(),
        });
    }

    if (
      delegationResult.status === 'failure' ||
      delegationResult.result[0] === zeroBigInt
    ) {
      return registry.getElements(cache);
    }

    registry
      .addElementMultiple({
        label: 'Staked',
        name: ankrStakedContract.tokenName,
        tags: ['Staked'],
      })
      .addAsset({
        address: ankrStakedContract.token,
        amount: delegationResult.result[0].toString(),
      });

    if (
      rewardsResult.status === 'failure' ||
      rewardsResult.result === zeroBigInt
    ) {
      return registry.getElements(cache);
    }

    registry
      .addElementMultiple({
        label: 'Rewards',
        name: ankrStakedContract.tokenName,
        tags: ['Rewards', 'Staked'],
      })
      .addAsset({
        address: ankrStakedContract.token,
        amount: rewardsResult.result.toString(),
      });

    return registry.getElements(cache);
  };
  return {
    id: `${platformId}-${networkId}-staked`,
    networkId,
    executor,
  };
}
