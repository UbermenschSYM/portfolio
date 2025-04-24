import { EvmNetworkIdType, TokenPriceSource } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import {
  MASTERCHEF_V1,
  MASTERCHEF_V2,
  PLATFORM_ID,
  FARMING_POOLS_KEY,
  DEFAULT_DECIMALS,
} from './constants';
import { FarmingPool } from './types';
import {
  getV1Pools,
  getV2Pools,
  getTokenPrices,
  getLpTokenPrice,
} from './helpers';

/**
 * This job fetches pools from MasterChef V1 and V2 contracts to get LP token pairs.
 * For each pair, it checks if there is a cached price. If there is no cached price,
 * or if the cached price comes from SushiSwap API, it fetches fresh prices from the API.
 * This improves price coverage from 204 pairs to 268 pairs (out of 417 total pairs).
 * @param networkId - The network ID
 * @param chainId - The chain ID
 * @returns The job
 */
export const getFarmingJob = (
  networkId: EvmNetworkIdType,
  chainId: number
): Job => {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const [v1Pools, v2Pools] = await Promise.all([
      getV1Pools(client, MASTERCHEF_V1),
      getV2Pools(client, MASTERCHEF_V2),
    ]);

    // Get unique LP tokens
    const uniqueLpTokens = [
      ...new Set([...v1Pools, ...v2Pools].map((pool) => pool.lpToken)),
    ];

    // Filter tokens that need price update
    const tokensToUpdate = [];
    const sources: TokenPriceSource[] = [];
    for (const token of uniqueLpTokens) {
      const price = await cache.getTokenPrice(token, networkId);
      if (!price || price.elementName === 'SushiSwap API') {
        tokensToUpdate.push(token);
      }
    }

    if (tokensToUpdate.length > 0) {
      const sushiswapTokenPrices = await getTokenPrices(chainId);
      const timestamp = Date.now();

      for (const pairAddress of tokensToUpdate) {
        const priceData = await getLpTokenPrice(
          client,
          pairAddress as Address,
          networkId,
          cache,
          sushiswapTokenPrices
        );

        if (priceData) {
          sources.push({
            id: PLATFORM_ID,
            address: pairAddress,
            decimals: DEFAULT_DECIMALS,
            networkId,
            platformId: PLATFORM_ID,
            price: priceData.price,
            timestamp,
            weight: 1,
            elementName: 'SushiSwap API',
            underlyings: priceData.underlyings,
          });
        }
      }
    }

    const poolsByMasterChef = {
      [MASTERCHEF_V1]: v1Pools,
      [MASTERCHEF_V2]: v2Pools,
    } as { [key: Address]: FarmingPool[] };

    await Promise.all([
      cache.setTokenPriceSources(sources),
      cache.setItem(FARMING_POOLS_KEY, poolsByMasterChef, {
        prefix: PLATFORM_ID,
        networkId,
      }),
    ]);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-farming-pools`,
    executor,
    labels: ['normal'],
  };
};
