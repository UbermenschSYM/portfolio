import { EvmNetworkIdType, LogManager } from '@sonarwatch/portfolio-core';
import { Address, ContractFunctionConfig } from 'viem';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { yieldAbi } from './abis';
import {
  PLATFORM_ID,
  YIELD_ADDRESSES,
  CONVERSION_RATE_DIVISOR,
  SPARK_YIELD_POOLS_KEY,
} from './constants';
import { SparkYieldPool } from './types';
import { executeGroupedMulticall } from '../../utils/octav/splitMulticallResult';

export default function getSparkYieldJob(networkId: EvmNetworkIdType): Job {
  const client = getEvmClient(networkId);

  const executor: JobExecutor = async (cache: Cache) => {
    const yieldInfoCalls = YIELD_ADDRESSES.map<
      Readonly<
        [
          ContractFunctionConfig<typeof yieldAbi, 'asset'>,
          ContractFunctionConfig<typeof yieldAbi, 'convertToAssets'>
        ]
      >
    >((address) => [
      {
        address,
        abi: yieldAbi,
        functionName: 'asset',
      } as const,
      {
        address,
        abi: yieldAbi,
        functionName: 'convertToAssets',
        args: [BigInt(CONVERSION_RATE_DIVISOR)],
      } as const,
    ]);

    const [underlyingAssetsRes, conversionRatesRes] =
      await executeGroupedMulticall<[Address, bigint]>(client, yieldInfoCalls);

    const yieldPools: SparkYieldPool[] = [];
    YIELD_ADDRESSES.forEach((yieldAddress, index) => {
      if (
        index < underlyingAssetsRes.length &&
        index < conversionRatesRes.length
      ) {
        const underlyingAsset = underlyingAssetsRes[index];
        const conversionRateRaw = conversionRatesRes[index];

        if (!underlyingAsset || conversionRateRaw === undefined) {
          LogManager.getLogger().warn(
            {
              fn: 'getSparkYieldJob',
              platform: PLATFORM_ID,
              networkId,
              yieldAddress,
            },
            `Incomplete data received for yield address ${yieldAddress} on ${networkId}`
          );
          return;
        }

        yieldPools.push({
          yieldAddress,
          underlyingAsset,
          conversionRate: new BigNumber(conversionRateRaw.toString()),
        });
      }
    });

    await cache.setItem(SPARK_YIELD_POOLS_KEY, yieldPools, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-yield`,
    executor,
    labels: ['normal'],
  };
}
