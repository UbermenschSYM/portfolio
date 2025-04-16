import { EvmNetworkIdType, PortfolioElement } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import {
  PLATFORM_ID,
  METRONOME_MARKETS_KEY,
  DEFAULT_DECIMALS,
} from './constants';
import { MetronomeMarket } from './types';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { getBalances } from '../../utils/evm/getBalances';

export default function getMetronomeFetcher(
  networkId: EvmNetworkIdType
): Fetcher {
  const executor: FetcherExecutor = async (
    owner: string,
    cache: Cache
  ): Promise<PortfolioElement[]> => {
    const ownerAddress = getAddress(owner);
    const markets = await cache.getItem<MetronomeMarket[]>(
      METRONOME_MARKETS_KEY,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );

    if (!markets || markets.length === 0) {
      console.info(`No Metronome markets found in cache for ${networkId}.`);
      return [];
    }

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    const element = elementRegistry.addElementBorrowlend({
      label: 'Lending',
    });

    const lendMarkets = markets.filter((m) => m.category === 'lend');
    const borrowMarkets = markets.filter((m) => m.category === 'borrow');

    const sortedMarkets = [...lendMarkets, ...borrowMarkets];

    const balances = await getBalances(
      ownerAddress,
      sortedMarkets.map((m) => m.marketAddress),
      networkId
    );

    const lendBalances = balances.slice(0, lendMarkets.length);
    const borrowBalances = balances.slice(lendMarkets.length);

    // --- Fetch Lend Balances ---
    if (lendMarkets.length > 0) {
      lendMarkets.forEach((market, i) => {
        const balance = new BigNumber(lendBalances[i]?.toString() ?? '0');
        if (balance.isZero()) return;

        const tokenFactor = new BigNumber(10).pow(
          market.underlying.decimals ?? DEFAULT_DECIMALS
        );

        const adjustedBalance = market.underlying.pricePerShare
          ? balance.multipliedBy(
              new BigNumber(market.underlying.pricePerShare).dividedBy(
                tokenFactor
              )
            )
          : balance;

        element.addSuppliedAsset({
          address:
            market.underlying.underlyingTokenAddress ||
            market.underlying.address,
          amount: adjustedBalance,
        });
      });
    }

    // --- Fetch Borrow Balances ---
    if (borrowMarkets.length > 0) {
      borrowMarkets.forEach((market, i) => {
        const borrowedAmount = new BigNumber(
          borrowBalances[i]?.toString() ?? '0'
        );
        if (borrowedAmount.isZero()) return;

        if (borrowedAmount.isGreaterThan(0)) {
          element.addBorrowedAsset({
            address: market.underlying.address,
            amount: borrowedAmount,
          });
        }
      });
    }

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-positions`,
    networkId,
    executor,
  };
}
