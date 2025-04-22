import { EvmNetworkIdType, LogManager } from '@sonarwatch/portfolio-core';
import { Address, getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import {
  PLATFORM_ID,
  SILOS_INCENTIVE_CONTROLLER_ADDRESSES,
  SILOS_REWARD_VAULTS_KEY,
} from './constants';
import { rewardAbi, rewardTokenAbi } from './abis';
import { Cache } from '../../Cache';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';

function fetcher(networkId: EvmNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    // Get reward vault addresses from cache
    const rewardVaultAddresses = await cache.getItem<Address[]>(
      SILOS_REWARD_VAULTS_KEY,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );

    if (!rewardVaultAddresses || rewardVaultAddresses.length === 0) {
      LogManager.getLogger().error(
        {
          fn: 'siloRewardFetcher',
          platform: PLATFORM_ID,
          networkId,
          owner,
        },
        `No reward vault addresses found for ${networkId}`
      );
      return [];
    }

    // The call doesn't work with 350 addresses
    const batchSize = 300;
    const numberOfBatches = Math.ceil(rewardVaultAddresses.length / batchSize);

    const client = getEvmClient(networkId);
    const ownerAddress = getAddress(owner);

    // Calls structure: [token_c0, balance_c0_b0, ..., balance_c0_bN, token_c1, ...]
    const rewardCalls = SILOS_INCENTIVE_CONTROLLER_ADDRESSES.flatMap(
      (controller) => [
        {
          address: controller,
          abi: rewardTokenAbi,
          functionName: 'REWARD_TOKEN',
        } as const,
        ...Array(numberOfBatches)
          .fill(0)
          .map(
            (_, batch) =>
              ({
                address: controller,
                abi: rewardAbi,
                functionName: 'getRewardsBalance',
                args: [
                  rewardVaultAddresses.slice(
                    batch * batchSize,
                    (batch + 1) * batchSize
                  ),
                  ownerAddress,
                ],
              } as const)
          ),
      ]
    );

    // Get the single results array
    const results = await client.multicall({
      contracts: [...rewardCalls],
    });

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

    const callsPerController = 1 + numberOfBatches; // 1 token call + N balance calls

    for (let i = 0; i < SILOS_INCENTIVE_CONTROLLER_ADDRESSES.length; i++) {
      const tokenIndex = i * callsPerController;

      if (results[tokenIndex].status !== 'success') continue;

      const token = results[tokenIndex].result as Address;

      // Use a Set to track unique balance amounts since there are duplicates per batch
      const uniqueBalances = new Set<bigint>();

      // Process all balance batches for this controller
      for (let batchIndex = 1; batchIndex <= numberOfBatches; batchIndex++) {
        const balanceIndex = tokenIndex + batchIndex;
        const balanceResult = results[balanceIndex];

        if (balanceResult.status === 'success' && balanceResult.result) {
          uniqueBalances.add(BigInt(balanceResult.result));
        }
      }

      const totalBalance = Array.from(uniqueBalances).reduce(
        (sum, balance) => sum + balance,
        0n
      );

      // Only add to registry if there's a balance
      if (totalBalance > 0n) {
        elementRegistry
          .addElementMultiple({
            label: 'Rewards',
          })
          .addAsset({
            address: token,
            amount: totalBalance.toString(),
          });
      }
    }

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-rewards`,
    networkId,
    executor,
  };
}

export default fetcher;
