import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { cacheKey } from './constants';
import { getBalances } from '../../utils/evm/getBalances';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { zeroBigInt } from '../../utils/misc/constants';

export default function getPositionsV2Fetcher(
  networkId: EvmNetworkIdType,
  platformId: string,
  version?: string
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const pairsV2 = await cache.getItem<string[]>(cacheKey, {
      prefix: platformId,
      networkId,
    });
    if (!pairsV2) return [];

    const uniqueAddresses = [...new Set(pairsV2)];
    const balances = await getBalances(owner, uniqueAddresses, networkId);

    const registry = new ElementRegistry(networkId, platformId);

    uniqueAddresses.forEach((address, index) => {
      const balance = balances[index];

      if (!balance || balance === zeroBigInt) return;

      const liquidity = registry
        .addElementLiquidity({
          name: version,
          label: 'LiquidityPool',
        })
        .addLiquidity();

      liquidity.addAsset({
        address,
        amount: balance.toString(),
      });
    });

    return registry.getElements(cache);
  };

  return {
    executor,
    id: `${platformId}-${networkId}-positions`,
    networkId,
  };
}
