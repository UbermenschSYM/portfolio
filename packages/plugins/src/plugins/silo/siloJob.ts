import { EvmNetworkIdType, LogManager } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { poolAbi } from './abis';
import {
  PLATFORM_ID,
  SILOS_POOLS_KEY,
  SILOS_REWARD_VAULTS_KEY,
} from './constants';
import {
  fetchSubgraphVaultsAndRewards,
  processAssetsWithState,
  fetchAndUpdatePoolDetails,
} from './helper';
import { AssetsWithStateResult } from './types';
import { mapToSuccess } from '../../utils/octav/mapToSuccess';

export const getSiloJob = (networkId: EvmNetworkIdType): Job => {
  const client = getEvmClient(networkId);

  const executor: JobExecutor = async (cache: Cache) => {
    // Fetch Vaults and Reward Vault addresses from Subgraph
    const { vaults, rewardVaults } = await fetchSubgraphVaultsAndRewards();

    if (!vaults || vaults.length === 0) {
      console.info(
        `No vaults found via subgraph for ${PLATFORM_ID} on ${networkId}`
      );
    }

    await cache.setItem(SILOS_REWARD_VAULTS_KEY, rewardVaults, {
      prefix: PLATFORM_ID,
      networkId,
    });

    const assetsWithStatesRes = await client.multicall({
      contracts: vaults.map(
        (vault) =>
          ({
            address: vault,
            abi: poolAbi,
            functionName: 'getAssetsWithState',
          } as const)
      ),
    });
    const successfulAssetsWithStatesRes = mapToSuccess(
      assetsWithStatesRes
    ) as AssetsWithStateResult[];

    // Process initial pool data
    const initialPools = processAssetsWithState(
      successfulAssetsWithStatesRes,
      vaults
    );
    if (initialPools.length === 0) {
      LogManager.getLogger().warn(
        {
          fn: 'getSiloJob',
          platform: PLATFORM_ID,
          networkId,
        },
        `No pools could be derived from vaults for ${PLATFORM_ID} on ${networkId}`
      );
    }

    // Fetch detailed pool info (assets, conversion rates)
    const finalPools = await fetchAndUpdatePoolDetails(client, initialPools);

    await cache.setItem(SILOS_POOLS_KEY, finalPools, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-pools`,
    executor,
    labels: ['normal'],
  };
};
