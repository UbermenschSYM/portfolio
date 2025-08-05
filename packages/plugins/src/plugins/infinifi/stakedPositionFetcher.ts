import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from "../../Fetcher";
import { getBalances } from '../../utils/evm/getBalances';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { zeroBigInt } from '../../utils/misc/constants';
import { ONE_ETHER_IN_WEI, PLATFORM_ID, STAKED_POSITIONS_CACHE_KEY } from './constant';
import { InfinifiAppTokens } from './types';

export default function getStakedPositionFetcher(
  networkId: EvmNetworkIdType,
  platformId: string,
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {

    const stakedPositions = await cache.getItem<InfinifiAppTokens[]>(
      STAKED_POSITIONS_CACHE_KEY,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );
    if (!stakedPositions || stakedPositions.length === 0) return [];

    const registry = new ElementRegistry(networkId, platformId);

    const balances = await getBalances(
      getAddress(owner),
      stakedPositions.map((p) => p.appTokenAddress),
      networkId
    );

    balances.forEach((balanceRaw, index) => {
      if (!balanceRaw || balanceRaw === zeroBigInt) return;

      const [underlyingAddress, conversionRateRaw] = [
        stakedPositions[index].underlyingAsset,
        stakedPositions[index].conversionRate
      ];
      const underlyingAmount = new BigNumber(balanceRaw.toString())
        .multipliedBy(conversionRateRaw)
        .dividedBy(ONE_ETHER_IN_WEI);

      const element = registry
        .addElementLiquidity({
          label: 'Staked',
        }).addLiquidity();

      element.addAsset({
        address: underlyingAddress,
        amount: underlyingAmount.toString(),
      });
    })

    return registry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-staked-positions`,
    executor,
    networkId,
  };
}