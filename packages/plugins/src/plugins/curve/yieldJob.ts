import { NetworkId } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { scrvUSDAddressABI } from './abis';
import {
  PLATFORM_ID,
  SCRV_USD_ADDRESS,
  YIELD_CONVERSION_CACHE_PREFIX,
} from './constants';
import { ethFactorBigInt } from '../../utils/evm/constants';

const NETWORK_ID = NetworkId.ethereum;

const executor: JobExecutor = async (cache) => {
  const client = getEvmClient(NETWORK_ID);

  const rate = await client.readContract({
    abi: scrvUSDAddressABI,
    address: SCRV_USD_ADDRESS,
    functionName: 'convertToAssets',
    args: [ethFactorBigInt],
  });

  await cache.setItem(YIELD_CONVERSION_CACHE_PREFIX, rate.toString(), {
    prefix: YIELD_CONVERSION_CACHE_PREFIX,
    networkId: NETWORK_ID,
  });
};

const yieldConversionJob: Job = {
  id: `${PLATFORM_ID}-yield-conversion`,
  executor,
  labels: ['normal'],
};

export default yieldConversionJob;
