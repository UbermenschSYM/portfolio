import {
  EvmNetworkIdType,
  LogManager,
  PortfolioElement,
} from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import {
  CONVERSION_RATE_DIVISOR,
  PLATFORM_ID,
  SPARK_YIELD_POOLS_KEY,
} from './constants';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { SparkYieldPool } from './types';
import { getBalances } from '../../utils/evm/getBalances';
import { zeroBigInt } from '../../utils/misc/constants';

export default function getSparkYieldFetcher(
  networkId: EvmNetworkIdType
): Fetcher {
  const executor: FetcherExecutor = async (
    owner: string,
    cache: Cache
  ): Promise<PortfolioElement[]> => {
    const ownerAddress = getAddress(owner);
    const yieldPools = await cache.getItem<SparkYieldPool[]>(
      SPARK_YIELD_POOLS_KEY,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );

    if (!yieldPools || yieldPools.length === 0) {
      LogManager.getLogger().warn(
        {
          fn: 'getSparkYieldFetcher',
          platform: PLATFORM_ID,
          networkId,
        },
        `No Spark yield pools found in cache for ${networkId}. Skipping fetcher.`
      );
      return [];
    }

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

    const balances = await getBalances(
      ownerAddress,
      yieldPools.map((p) => p.yieldAddress),
      networkId
    );

    balances.forEach((balanceRaw, index) => {
      if (!balanceRaw || balanceRaw === zeroBigInt) return;

      const pool = yieldPools[index];
      const amount = new BigNumber(balanceRaw.toString());

      const { conversionRate } = pool;

      const underlyingAmount = amount
        .multipliedBy(conversionRate)
        .dividedBy(CONVERSION_RATE_DIVISOR);

      if (underlyingAmount.isLessThanOrEqualTo(0)) return;

      elementRegistry
        .addElementMultiple({
          label: 'Yield',
        })
        .addAsset({
          address: pool.underlyingAsset,
          amount: underlyingAmount,
        });
    });

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-yield`,
    networkId,
    executor,
  };
}
