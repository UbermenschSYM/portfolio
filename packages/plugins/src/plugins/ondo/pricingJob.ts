import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { Cache } from '../../Cache';
import {
  CACHE_KEY_OUSG_CONVERSION,
  CACHE_KEY_USDY_CONVERSION,
  configsMap,
  platformId,
} from './constants';
import { rousgTokenAbi, rusdyTokenAbi } from './abi';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { zeroBigInt } from '../../utils/misc/constants';

const PLATFORM_ID = platformId;
export default function getPricingJob(networkId: EvmNetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const configs = configsMap.get(networkId);
    if (!configs) {
      throw new Error(`No configuration found for network ${networkId}`);
    }

    const [
      rusdyToUsdyConversion,
      usdyMultiplier,
      rousgToOusgConversion,
      ousgMultiplier,
    ] = await client.multicall({
      contracts: [
        {
          abi: rusdyTokenAbi,
          address: configs.rusdyToken,
          functionName: 'getSharesByRUSDY',
          args: [ethFactorBigInt],
        },
        {
          abi: rusdyTokenAbi,
          address: configs.rusdyToken,
          functionName: 'USDY_TO_RUSDY_SHARES_MULTIPLIER',
        },
        {
          abi: rousgTokenAbi,
          address: configs.rousgToken,
          functionName: 'getSharesByROUSG',
          args: [ethFactorBigInt],
        },
        {
          abi: rousgTokenAbi,
          address: configs.rousgToken,
          functionName: 'OUSG_TO_ROUSG_SHARES_MULTIPLIER',
        },
      ],
      allowFailure: false,
    });

    if (usdyMultiplier === zeroBigInt || ousgMultiplier === zeroBigInt) {
      // just for safety for division, should never happen
      throw new Error('Invalid conversion rates');
    }

    await cache.setItems(
      [
        {
          key: CACHE_KEY_USDY_CONVERSION,
          value: (rusdyToUsdyConversion / usdyMultiplier).toString(),
        },
        {
          key: CACHE_KEY_OUSG_CONVERSION,
          value: (rousgToOusgConversion / ousgMultiplier).toString(),
        },
      ],
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-pricing`,
    executor,
    labels: ['normal'],
  };
}
