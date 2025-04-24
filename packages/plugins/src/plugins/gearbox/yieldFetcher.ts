import { getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { Cache } from '../../Cache';
import {
  GEARBOX_V3_POOLS_PREFIX,
  GearboxNetworkIdType,
  PLATFORM_ID,
} from './constants';
import { zeroBigInt } from '../../utils/misc/constants';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { EnrichedYieldPool } from './types';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { getBalances } from '../../utils/evm/getBalances';

export function yieldFetcher(networkId: GearboxNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const yieldPools = await cache.getItem<EnrichedYieldPool[]>(
      GEARBOX_V3_POOLS_PREFIX,
      {
        networkId,
        prefix: GEARBOX_V3_POOLS_PREFIX,
      }
    );
    if (!yieldPools?.length) return [];

    const ownerAddress = getAddress(owner);

    const balanceResponses = await getBalances(
      ownerAddress,
      yieldPools.map((p) => p.poolAddress),
      networkId
    );

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

    for (let i = 0; i < balanceResponses.length; i++) {
      const balanceRes = balanceResponses[i];
      const pool = yieldPools[i];

      if (!balanceRes || balanceRes === zeroBigInt) continue;

      const shares = balanceRes;
      const conversionRate = BigInt(pool.conversionRate);
      const underlyingBalance = (shares * conversionRate) / ethFactorBigInt;

      if (underlyingBalance === zeroBigInt) continue;

      const element = elementRegistry.addElementMultiple({
        label: 'Yield',
        name: pool.name,
      });

      element.addAsset({
        address: pool.asset,
        amount: underlyingBalance.toString(),
      });
    }

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-yield`,
    networkId,
    executor,
  };
}
