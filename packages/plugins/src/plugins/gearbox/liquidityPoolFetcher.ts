import { getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';

import { Cache } from '../../Cache';
import {
  GEARBOX_V1_POOLS_PREFIX,
  GearboxNetworkIdType,
  PLATFORM_ID,
} from './constants';
import { zeroBigInt } from '../../utils/misc/constants';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { V1PoolInfo } from './types';
import { getBalances } from '../../utils/evm/getBalances';
import { rayBigInt } from '../../utils/evm/constants';

export function lpFetcher(networkId: GearboxNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const lpPools = await cache.getItem<V1PoolInfo[]>(GEARBOX_V1_POOLS_PREFIX, {
      networkId,
      prefix: GEARBOX_V1_POOLS_PREFIX,
    });
    if (!lpPools?.length) return [];

    const ownerAddress = getAddress(owner);

    const dieselBalances = await getBalances(
      ownerAddress,
      lpPools.map((p) => p.dieselToken),
      networkId
    );

    const poolsWithUnderlyingBalances = [];
    for (let i = 0; i < dieselBalances.length; i++) {
      const balance = dieselBalances[i];
      const pool = lpPools[i];

      if (!balance || balance === zeroBigInt) continue;

      // The dieselRate was serialized as a string for JSON compatibility in the job; here its convert it back to BigInt for arithmetic.
      const dieselRate = BigInt(pool.dieselRate);
      const underlyingBalance = (balance * dieselRate) / rayBigInt;

      poolsWithUnderlyingBalances.push({
        ...pool,
        dieselBalance: balance,
        underlyingBalance,
      });
    }
    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

    for (const position of poolsWithUnderlyingBalances) {
      const element = elementRegistry
        .addElementLiquidity({
          label: 'LiquidityPool',
          platformId: PLATFORM_ID,
        })
        .addLiquidity();

      element.addAsset({
        address: position.underlyingToken,
        amount: position.underlyingBalance.toString(),
      });
    }

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-lp`,
    networkId,
    executor,
  };
}
