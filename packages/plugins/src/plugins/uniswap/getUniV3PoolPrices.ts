import { EvmNetworkIdType, TokenPriceSource } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import BigNumber from 'bignumber.js';
import { Job, JobExecutor } from '../../Job';
import { calculateTotalTVL, fetchPools } from './helpers';
import { Cache } from '../../Cache';
import getSourceWeight from '../../utils/misc/getSourceWeight';
import { MIN_POOL_TVL } from './constants';

export default function getUniV3PoolPrices(
  networkId: EvmNetworkIdType,
  platformId: string,
  graphEndpoint?: string
): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    if (!graphEndpoint) {
      throw new Error(
        `UniV3 pool-price job mis-configured – missing subgraph endpoint for ${platformId}/${networkId}`
      );
    }

    const pools = await fetchPools(graphEndpoint);

    if (pools.length === 0) {
      throw new Error('No univ3 pools found');
    }

    const uniqueTokens = new Set(
      pools.flatMap((p) => [getAddress(p.token0.id), getAddress(p.token1.id)])
    );

    const priceMap = await cache.getTokenPricesAsMap(uniqueTokens, networkId);

    const priceSources: TokenPriceSource[] = [];
    const timestamp = Date.now();

    for (const pool of pools) {
      const { token0, token1 } = pool;
      const addr0 = getAddress(token0.id);
      const addr1 = getAddress(token1.id);
      const tp0 = priceMap.get(addr0);
      const tp1 = priceMap.get(addr1);

      // Need exactly one side priced to solve the other.
      if ((tp0 && tp1) || (!tp0 && !tp1)) continue;

      const decimals0 = Number(token0.decimals);
      const decimals1 = Number(token1.decimals);

      // calculate token1 price from token0
      if (tp0 && !tp1) {
        const poolPrice0 = new BigNumber(pool.token0Price);
        if (poolPrice0.isZero()) continue;

        const price1 = new BigNumber(tp0.price)
          .times(poolPrice0) // token1 per token0
          .toNumber();

        const totalTVL = calculateTotalTVL(
          tp0.price,
          pool.totalValueLockedToken0,
          price1,
          pool.totalValueLockedToken1
        );

        if (totalTVL.lt(MIN_POOL_TVL)) continue;

        priceSources.push({
          id: platformId,
          networkId,
          platformId,
          address: addr1,
          price: price1,
          decimals: decimals1,
          timestamp,
          weight: getSourceWeight(totalTVL),
        });
      }

      // calculate token0 price from token1
      if (!tp0 && tp1) {
        const poolPrice1 = new BigNumber(pool.token1Price);
        if (poolPrice1.isZero()) continue;

        const price0 = new BigNumber(tp1.price)
          .times(poolPrice1) // token0 per token1
          .toNumber();

        // the tvl from the graph can be wrong so we recalculate it
        const totalTVL = calculateTotalTVL(
          price0,
          pool.totalValueLockedToken0,
          tp1.price,
          pool.totalValueLockedToken1
        );

        if (totalTVL.lt(MIN_POOL_TVL)) continue;

        priceSources.push({
          id: platformId,
          networkId,
          platformId,
          address: addr0,
          price: price0,
          decimals: decimals0,
          timestamp,
          weight: getSourceWeight(totalTVL),
        });
      }
    }

    if (priceSources.length === 0) return;

    await cache.setTokenPriceSources(priceSources);
  };

  return {
    executor,
    id: `${platformId}-${networkId}-pool-prices`,
    labels: ['normal'],
  };
}
