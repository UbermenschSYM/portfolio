import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import { ONE_ETHER_IN_WEI, PLATFORM_ID, STAKED_POSITIONS_CACHE_KEY } from './constant';
import { getEvmClient } from '../../utils/clients';
import { InfinifiAppTokens } from './types';
import { stakingAbi } from './abis';
import { isSuccessful } from '../../utils/octav/isSuccessful';

export default function getStakedPositionJob(
  networkId: EvmNetworkIdType,
  stakedPositionAddresses: Address[]
): Job {
  const executor: JobExecutor = async (cache: Cache) => {

    const client = getEvmClient(networkId);

    const stakedPositionsRaw = await Promise.all(stakedPositionAddresses.map(async (stakedTokenAddress) => {
      const [underlyingAsset, conversionRateRaw] = await client.multicall({
        contracts: [
          {
            abi: stakingAbi,
            address: stakedTokenAddress,
            functionName: 'asset',
          },
          {
            abi: stakingAbi,
            address: stakedTokenAddress,
            functionName: 'convertToAssets',
            args: [BigInt(ONE_ETHER_IN_WEI)],
          }
        ]
      })

      if (!isSuccessful(underlyingAsset) || !isSuccessful(conversionRateRaw)) return null;

      return {
        appTokenAddress: stakedTokenAddress,
        underlyingAsset: underlyingAsset.result,
        conversionRate: new BigNumber(conversionRateRaw.result.toString()),
      }
    }))

    const stakedPositions = stakedPositionsRaw.filter((p) => p !== null) as InfinifiAppTokens[]

    await cache.setItem(STAKED_POSITIONS_CACHE_KEY, stakedPositions, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-staked-positions`,
    executor,
    labels: ['normal'],
  };
}
