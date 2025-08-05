import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from "../../Fetcher";
import { LOCKED_POSITIONS_CACHE_KEY, ONE_ETHER_IN_WEI, PLATFORM_ID } from './constant';
import { getBalances } from '../../utils/evm/getBalances';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { zeroBigInt } from '../../utils/misc/constants';
import { InfinifiAppTokens } from './types';

export default function getLockedPositionFetcher(
  networkId: EvmNetworkIdType,
  platformId: string,
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {

    const lockedPositions = await cache.getItem<InfinifiAppTokens[]>(
      LOCKED_POSITIONS_CACHE_KEY,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );
    if (!lockedPositions || lockedPositions.length === 0) return [];

    const registry = new ElementRegistry(networkId, platformId);

    const balances = await getBalances(
      getAddress(owner),
      lockedPositions.map((p) => p.appTokenAddress),
      networkId
    );

    balances.forEach((balanceRaw, index) => {
      if (!balanceRaw || balanceRaw === zeroBigInt) return;

      const [underlyingAsset, conversionRateRaw] = [
        lockedPositions[index].underlyingAsset,
        lockedPositions[index].conversionRate
      ];
      const underlyingAmount = new BigNumber(balanceRaw.toString())
        .multipliedBy(conversionRateRaw)
        .dividedBy(ONE_ETHER_IN_WEI);

      const element = registry
        .addElementLiquidity({
          label: 'Deposit',
        }).addLiquidity();

      element.addAsset({
        address: underlyingAsset,
        amount: underlyingAmount.toString(),
      });
    })

    return registry.getElements(cache);
  };

  return {
    id: `${platformId}-${networkId}-locked-positions`,
    executor,
    networkId,
  };
}