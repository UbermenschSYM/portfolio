import { getAddress } from 'viem';
import { NetworkId } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { zeroBigInt } from '../../utils/misc/constants';
import { getBalances } from '../../utils/evm/getBalances';
import {
  CRV_USD_ADDRESS,
  PLATFORM_ID,
  SCRV_USD_ADDRESS,
  YIELD_CONVERSION_CACHE_PREFIX,
} from './constants';
import { ethFactorBigInt } from '../../utils/evm/constants';

const NETWORK_ID = NetworkId.ethereum;
const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const yieldConversionRateStr = await cache.getItem<string>(
    YIELD_CONVERSION_CACHE_PREFIX,
    {
      networkId: NETWORK_ID,
      prefix: YIELD_CONVERSION_CACHE_PREFIX,
    }
  );
  if (!yieldConversionRateStr) return [];

  const yieldConversionRate = BigInt(yieldConversionRateStr);

  const ownerAddress = getAddress(owner);

  const [scrvUSDBalance] = await getBalances(
    ownerAddress,
    [SCRV_USD_ADDRESS],
    NETWORK_ID
  );
  if (!scrvUSDBalance || scrvUSDBalance === zeroBigInt) {
    return [];
  }

  const crvUSDBalance =
    (scrvUSDBalance * yieldConversionRate) / ethFactorBigInt;

  const elementRegistry = new ElementRegistry(NETWORK_ID, PLATFORM_ID);
  const element = elementRegistry.addElementMultiple({
    label: 'Yield',
    name: 'scrvUSD',
  });

  element.addAsset({
    address: CRV_USD_ADDRESS,
    amount: crvUSDBalance.toString(),
  });

  return elementRegistry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-yield`,
  networkId: NETWORK_ID,
  executor,
};

export default fetcher;
