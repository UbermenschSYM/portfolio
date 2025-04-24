import { NetworkIdType, TokenPriceSource } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { DEFAULT_DECIMALS, PLATFORM_ID } from './constants';
import { Cache } from '../../Cache';
import { getTokenPrices } from './helpers';

export function getPoolTokenPricesJob(
  networkId: NetworkIdType,
  chainId: number
): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const tokenPrices = await getTokenPrices(chainId);
    const timestamp = Date.now();

    const sources: TokenPriceSource[] = Object.entries(tokenPrices).map(
      ([address, price]) => ({
        id: `${PLATFORM_ID}-${address}`,
        address,
        networkId,
        platformId: PLATFORM_ID,
        price,
        timestamp,
        weight: 0,
        decimals: DEFAULT_DECIMALS,
      })
    );

    await cache.setTokenPriceSources(sources);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-token-prices`,
    executor,
    labels: ['normal'],
  };
}
