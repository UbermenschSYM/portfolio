import { EvmNetworkIdType, TokenPriceSource } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getBalances } from '../../utils/evm/getBalances';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { zeroBigInt } from '../../utils/misc/constants';
import { Address } from 'viem';
import { PORTFOLIO_POSITIONS_CACHE_KEY } from './constant';

export default function getPortfolioPositionsFetcher(
  networkId: EvmNetworkIdType,
  platformId: string,
  version?: string
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const portfolioPositions = await cache.getItem<TokenPriceSource[]>(
      PORTFOLIO_POSITIONS_CACHE_KEY,
      {
        prefix: platformId,
        networkId,
      }
    );
    if (!portfolioPositions) throw new Error('No portfolio positions found');

    const balances = await getBalances(
      owner,
      portfolioPositions.map((x) => x.address),
      networkId
    );

    const registry = new ElementRegistry(networkId, platformId);

    portfolioPositions.forEach((address, index) => {
      const balance = balances[index];

      if (!balance || balance === zeroBigInt) return;

      const liquidity = registry
        .addElementLiquidity({
          name: version,
          label: 'Vault',
        })
        .addLiquidity();

      liquidity.addAsset({
        address: address.address,
        amount: balance.toString(),
      });
    });

    return registry.getElements(cache);
  };

  return {
    executor,
    id: `${platformId}-${networkId}-portfolio-positions`,
    networkId,
  };
}
