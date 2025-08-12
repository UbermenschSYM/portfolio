import { NetworkId, TokenPriceSource } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import Decimal from 'decimal.js';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { platformId } from './constants';
import { EkuboPool, EkuboToken } from './types';
import { MIN_POOL_TVL } from '../uniswap/constants';
import getSourceWeight from '../../utils/misc/getSourceWeight';
import { calculatePoolData, fetchPoolsAndTokens } from './helper';

const executor: JobExecutor = async (cache: Cache) => {
  const { pools, tokens } = await fetchPoolsAndTokens();

  const tokenMap = new Map<string, EkuboToken>(
    tokens.map((token) => [token.l2_token_address, token])
  );

  const poolMap = new Map<string, EkuboPool[]>();
  const uniqueTokens = new Set<string>();

  pools.forEach((pool) => {
    const poolList = poolMap.get(`${pool.token0}-${pool.token1}`) || [];
    poolList.push(pool);
    poolMap.set(`${pool.token0}-${pool.token1}`, poolList);

    uniqueTokens.add(pool.token0);
    uniqueTokens.add(pool.token1);
  });

  const priceMap = await cache.getTokenPricesAsMap(
    uniqueTokens,
    NetworkId.starknet
  );

  const priceSources: TokenPriceSource[] = [];
  const timestamp = Date.now();

  for (const poolsOfPair of poolMap.values()) {
    // token 0 and token 1 will be the same for all pools of a pair
    const pool = poolsOfPair[0];
    if (!pool) continue;

    const { token0, token1 } = pool;
    const tp0 = priceMap.get(token0);
    const tp1 = priceMap.get(token1);

    // Need exactly one side priced to solve the other.
    if ((tp0 && tp1) || (!tp0 && !tp1)) continue;

    const tokenData0 = tokenMap.get(token0);
    const tokenData1 = tokenMap.get(token1);

    const decimals0 = tp0?.decimals ?? tokenData0?.decimals;
    const decimals1 = tp1?.decimals ?? tokenData1?.decimals;

    if (
      typeof decimals0 !== 'number' ||
      !Number.isFinite(decimals0) ||
      typeof decimals1 !== 'number' ||
      !Number.isFinite(decimals1)
    ) {
      continue;
    }

    let bestPool: EkuboPool | undefined;
    let bestToken1PerToken0: Decimal | undefined;
    let bestTvlUsd = new BigNumber(0);

    // we find the best pool to get price from based on TVL
    // we use the full range to derive TVL from the pool
    // it can be inaccurate but its good enough for TVL filtering
    // other option is to make thousands of rpc/api calls to get
    // prev and next ticks. not feasible till multicall works properly.
    poolsOfPair.forEach((poolOfPair) => {
      const { amount0, amount1, token1PerToken0 } = calculatePoolData(
        poolOfPair,
        decimals0,
        decimals1
      );

      // derive both usd prices (one is priced, the other is derived via token1PerToken0)
      const usd0 = tp0
        ? new BigNumber(tp0.price)
        : new BigNumber(tp1!.price).div(token1PerToken0.toString());
      const usd1 = tp1
        ? new BigNumber(tp1.price)
        : new BigNumber(tp0!.price).times(token1PerToken0.toString());

      // conservative active TVL, take the min of both side
      const tvlUsd0 = amount0.times(usd0);
      const tvlUsd1 = amount1.times(usd1);
      const tvlUsd = BigNumber.min(tvlUsd0, tvlUsd1);

      if (tvlUsd.isLessThan(MIN_POOL_TVL * 10)) return;
      if (tvlUsd.isGreaterThan(bestTvlUsd)) {
        bestPool = poolOfPair;
        bestTvlUsd = tvlUsd;
        bestToken1PerToken0 = token1PerToken0;
      }
    });

    if (!bestPool || !bestToken1PerToken0) continue;

    const basePriceSource: Omit<
      TokenPriceSource,
      'price' | 'decimals' | 'address'
    > = {
      id: platformId,
      networkId: NetworkId.starknet,
      platformId,
      timestamp,
      weight: getSourceWeight(bestTvlUsd),
    };

    // calculate token1 price from token0
    if (tp0 && !tp1) {
      // token0 has price so token1 price = token0 price / token1PerToken0
      const price1 = new BigNumber(tp0.price).div(
        bestToken1PerToken0.toString()
      );

      priceSources.push({
        ...basePriceSource,
        price: price1.toNumber(),
        decimals: decimals1,
        address: token1,
      });
    }

    // calculate token0 price from token1
    if (tp1 && !tp0) {
      // token1 has price so token0 price = token1 price * token1PerToken0
      const price0 = new BigNumber(tp1.price).times(
        bestToken1PerToken0.toString()
      );

      priceSources.push({
        ...basePriceSource,
        price: price0.toNumber(),
        decimals: decimals0,
        address: token0,
      });
    }
  }

  await cache.setTokenPriceSources(priceSources);
};

const job: Job = {
  id: `${platformId}-pools`,
  executor,
  labels: ['normal'],
};
export default job;
