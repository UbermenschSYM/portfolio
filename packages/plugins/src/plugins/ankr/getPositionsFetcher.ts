import { getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { AnkrNetworkConfig } from './types';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { platformId } from './constants';
import { fetchBalancesAndRewards, fetchBalances } from './helpers';
import { Cache } from '../../Cache';
import { zeroBigInt } from '../../utils/misc/constants';

export function getPositionsFetcher(config: AnkrNetworkConfig): Fetcher {
  const {
    networkId,
    v2StakedContracts,
    ethStakedContract,
    ankrStakedContract,
  } = config;

  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);
    const registry = new ElementRegistry(networkId, platformId);

    const [
      contractsWithBalances,
      [delegationResult, rewardsResult, claimableResult],
    ] = await Promise.all([
      fetchBalances(v2StakedContracts, ownerAddress, networkId),
      fetchBalancesAndRewards(
        ankrStakedContract,
        ethStakedContract,
        ownerAddress,
        networkId
      ),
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

    if (
      claimableResult.status === 'success' &&
      claimableResult.result !== zeroBigInt
    ) {
      registry
        .addElementMultiple({
          label: 'Staked',
          name: ethStakedContract.tokenName,
          tags: ['Staked'],
        })
        .addAsset({
          address: ethStakedContract.token,
          amount: claimableResult.result.toString(),
        });
    }

    if (
      delegationResult.status === 'success' &&
      delegationResult.result[0] !== zeroBigInt
    ) {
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
    }

    if (
      rewardsResult.status === 'success' &&
      rewardsResult.result !== zeroBigInt
    ) {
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
    }

    return registry.getElements(cache);
  };
  return {
    id: `${platformId}-${networkId}-staked`,
    networkId,
    executor,
  };
}
