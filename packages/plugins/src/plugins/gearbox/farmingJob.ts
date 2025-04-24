import { Address, ContractFunctionConfig, MulticallResult } from 'viem';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import {
  CONVERT_TO_ASSETS_PRECISION,
  FARMING_POOLS,
  GEARBOX_FARMING_POOLS_PREFIX,
  GearboxNetworkIdType,
  PLATFORM_ID,
} from './constants';
import { getEvmClient } from '../../utils/clients';
import { farmingPoolABI, yieldPoolV3ABI } from './abis';
import { EnrichedFarmingPool } from './types';

export function farmingJob(networkId: GearboxNetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const farmingPoolResponses = await client.multicall({
      contracts: FARMING_POOLS.flatMap<
        ContractFunctionConfig<typeof farmingPoolABI>
      >((pool) => [
        { abi: farmingPoolABI, address: pool, functionName: 'stakingToken' },
        { abi: farmingPoolABI, address: pool, functionName: 'name' },
        { abi: farmingPoolABI, address: pool, functionName: 'rewardsToken' },
      ]),
    });

    const rawFarmingData: {
      poolAddress: Address;
      stakingToken: Address;
      name: string;
      rewardsToken: Address;
    }[] = [];

    for (let i = 0; i < farmingPoolResponses.length; i += 3) {
      const poolIndex = i / 3;
      const [stakingTokenRes, nameRes, rewardsTokenRes] = [
        farmingPoolResponses[i] as MulticallResult<Address>,
        farmingPoolResponses[i + 1] as MulticallResult<string>,
        farmingPoolResponses[i + 2] as MulticallResult<Address>,
      ];

      if (stakingTokenRes.error || nameRes.error || rewardsTokenRes.error)
        continue;

      rawFarmingData.push({
        poolAddress: FARMING_POOLS[poolIndex],
        stakingToken: stakingTokenRes.result,
        name: nameRes.result,
        rewardsToken: rewardsTokenRes.result,
      });
    }

    const stakingTokenResponses = await client.multicall({
      contracts: rawFarmingData.flatMap<
        ContractFunctionConfig<typeof yieldPoolV3ABI>
      >((pool) => [
        {
          abi: yieldPoolV3ABI,
          address: pool.stakingToken,
          functionName: 'convertToAssets',
          args: [CONVERT_TO_ASSETS_PRECISION],
        },
        {
          abi: yieldPoolV3ABI,
          address: pool.stakingToken,
          functionName: 'asset',
        },
      ]),
    });

    const enrichedFarmingPools: EnrichedFarmingPool[] = [];
    for (let i = 0; i < stakingTokenResponses.length; i += 2) {
      const poolIndex = i / 2;
      const convertRateRes = stakingTokenResponses[
        i
      ] as MulticallResult<bigint>;
      const assetRes = stakingTokenResponses[i + 1] as MulticallResult<Address>;

      if (convertRateRes.error || assetRes.error) continue;

      enrichedFarmingPools.push({
        ...rawFarmingData[poolIndex],
        underlyingAsset: assetRes.result,
        conversionRate: convertRateRes.result.toString(),
      });
    }

    await cache.setItem(GEARBOX_FARMING_POOLS_PREFIX, enrichedFarmingPools, {
      prefix: GEARBOX_FARMING_POOLS_PREFIX,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-farming-pools`,
    executor,
    labels: ['normal'],
  };
}
