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

    // Add elements for v2StakedContracts
    for (const { contract, balance } of contractsWithBalances) {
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

    // Add elements for ethStakedContracts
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

    // Add elements for ankrStakedContracts, using index 0 to get delegatedAmount
    // Index 1 with 'atEpoch' is not needed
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

    // Adding rewards elements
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
