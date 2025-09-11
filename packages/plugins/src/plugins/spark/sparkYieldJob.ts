import { EvmNetworkIdType, LogManager } from '@sonarwatch/portfolio-core';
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
import { isSuccessful } from '../../utils/octav/isSuccessful';

export default function getSparkYieldJob(networkId: EvmNetworkIdType): Job {
  const client = getEvmClient(networkId);

  const executor: JobExecutor = async (cache: Cache) => {
    const yieldInfoCalls = YIELD_ADDRESSES.flatMap((address) => [
      {
        abi: yieldAbi,
        address,
        functionName: 'asset',
      } as const,
      {
        abi: yieldAbi,
        address,
        functionName: 'convertToAssets',
        args: [BigInt(CONVERSION_RATE_DIVISOR)],
      } as const,
      {
        abi: yieldAbi,
        address,
        functionName: 'totalSupply',
      } as const,
    ]);

    const multicallResponse = await client.multicall({
      contracts: yieldInfoCalls,
    });

    if (multicallResponse.length !== yieldInfoCalls.length) {
      throw new Error(
        `Multicall response length (${multicallResponse.length}) does not match request (${yieldInfoCalls.length}).`
      );
    }

    const yieldPools = YIELD_ADDRESSES.map((yieldAddress, index) => {
      const baseIndex = index * 3;
      const [underlyingAsset, conversionRateRaw, totalSupplyRaw] = [
        multicallResponse[baseIndex],
        multicallResponse[baseIndex + 1],
        multicallResponse[baseIndex + 2],
      ];

      if (
        !isSuccessful(underlyingAsset) ||
        !isSuccessful(conversionRateRaw) ||
        !isSuccessful(totalSupplyRaw)
      )
        return null;

      if (totalSupplyRaw.result.toString() === '0') return null;

      return {
        yieldAddress,
        underlyingAsset: underlyingAsset.result.toString(),
        conversionRate: new BigNumber(conversionRateRaw.result.toString()),
      };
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
