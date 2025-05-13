import axios from 'axios';
import { NetworkIdType, TokenPriceSource } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { CurveTokenPriceResponse } from './types';
import { Cache } from '../../Cache';
import { CURVE_TOKEN_PRICES_API_URL, PLATFORM_ID } from './constants';

/**
 * @see https://api.curve.finance/v1/documentation/#/Tokens/get_getTokens_all__blockchainId_
 * Returns all tokens that can be found in Curve pools, on a specific chain.
 * Pools need at least $10k TVL for tokens to make this list.
 */
export function getPoolTokenPricesJob(networkId: NetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const { data } = await axios.get<CurveTokenPriceResponse>(
      `${CURVE_TOKEN_PRICES_API_URL}/${networkId}`
    );
    const { tokens } = data.data;
    const { generatedTimeMs } = data;

    const sources: TokenPriceSource[] = tokens.map((token) => ({
      address: token.address,
      decimals: token.decimals,
      id: PLATFORM_ID,
      networkId,
      platformId: PLATFORM_ID,
      price: token.usdPrice,
      timestamp: generatedTimeMs,
      weight: 0.1,
    }));
    await cache.setTokenPriceSources(sources);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-token-prices`,
    executor,
    labels: ['normal'],
  };
}
