import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';

import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import { LOCKED_POSITIONS_CACHE_KEY, lockerControllerAddress, PLATFORM_ID } from './constant';
import { getEvmClient } from '../../utils/clients';
import { InfinifiAppTokens } from './types';
import { lockingControllerAbi } from './abis';
import { isSuccessful } from '../../utils/octav/isSuccessful';

export default function getLockedPositionJob(
  networkId: EvmNetworkIdType,
): Job {
  const executor: JobExecutor = async (cache: Cache) => {

    const client = getEvmClient(networkId);
    const epochsRaw = await client.readContract({
      abi: lockingControllerAbi,
      address: lockerControllerAddress,
      functionName: 'getEnabledBuckets',
    });

    const lockerPositionsRaw = await Promise.all(epochsRaw.map(async epoch => {
      const [locker, rateRaw, underlyingAsset] = await client.multicall({
        contracts: [
          {
            abi: lockingControllerAbi,
            address: lockerControllerAddress,
            functionName: 'buckets',
            args: [epoch],
          },
          {
            abi: lockingControllerAbi,
            address: lockerControllerAddress,
            functionName: 'exchangeRate',
            args: [epoch],
          },
          {
            abi: lockingControllerAbi,
            address: lockerControllerAddress,
            functionName: 'receiptToken',
          }
        ]
      })
      if (!isSuccessful(locker) || !isSuccessful(rateRaw) || !isSuccessful(underlyingAsset)) return null;

      return {
        appTokenAddress: locker.result[0],
        underlyingAsset: underlyingAsset.result,
        conversionRate: new BigNumber(rateRaw.result.toString()),
      }
    }))

    const lockedPositions = lockerPositionsRaw.filter((p) => p !== null) as InfinifiAppTokens[]

    await cache.setItem(LOCKED_POSITIONS_CACHE_KEY, lockedPositions, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-locked-positions`,
    executor,
    labels: ['normal'],
  };
}
