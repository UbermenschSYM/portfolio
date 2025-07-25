import {
  NetworkIdType,
  UniTokenList,
  networks,
  walletTokensPlatformId,
  TokenPriceSource,
  UniTokenInfo,
  NetworkId,
} from '@sonarwatch/portfolio-core';
import axios from 'axios';
import {
  getCoingeckoSources,
  getTokensData,
  llamaIdByNetworkId,
} from './helpers';
import { Cache } from '../../Cache';
import { Job } from '../../Job';
import { LlamaPriceResponse } from './types';
import { LLAMA_PRICE_API_URL } from './constants';

const MAX_TOKENS_PER_CALL = 100;

export default function jobGeneratorDefillama(
  networkId: NetworkIdType,
  onlyWithGeckoExtensions = false
): Job {
  const network = networks[networkId];
  const llamaNetworkId = llamaIdByNetworkId[networkId];

  const executor = async (cache: Cache) => {
    const {
      data: { tokens: uniTokens = [] },
    } = await axios.get<UniTokenList>(network.tokenListUrl);

    if (!uniTokens.length) return;

    // sol has more than a million tokens now but we only get prices for a few thousand,
    // we can safely filter by extensions which was how it was filtered with the old job generator
    // the other prices will be derived from pool prices
    const filteredTokens = onlyWithGeckoExtensions
      ? uniTokens.filter((uniToken) => !!uniToken.extensions)
      : [...uniTokens];

    // save ram
    uniTokens.length = 0;

    const missingPriceTokens: UniTokenInfo[] = [];
    while (filteredTokens.length !== 0) {
      const currTokensDate = filteredTokens.splice(0, MAX_TOKENS_PER_CALL);

      const currentTokenDataMap = new Map(
        currTokensDate.map((token) => [
          `${llamaNetworkId}:${token.address}`,
          token,
        ])
      );

      const llamaTokensString = Array.from(currentTokenDataMap.keys()).join(
        ','
      );

      const { data } = await axios.get<LlamaPriceResponse>(
        `${LLAMA_PRICE_API_URL}/${llamaTokensString}`
      );

      const priceSources: TokenPriceSource[] = [];

      const timestamp = Date.now();
      for (const [key, tokenData] of currentTokenDataMap.entries()) {
        const priceSource = data.coins[key];

        if (!priceSource) {
          missingPriceTokens.push(tokenData);
          continue;
        }

        priceSources.push({
          address: tokenData.address,
          decimals: tokenData.decimals,
          id: 'coingecko', // using coingecko here as its always prioritized
          networkId,
          platformId: walletTokensPlatformId,
          price: priceSource.price,
          timestamp,
          weight: 0, // same as coingecko job
        });
      }

      await cache.setTokenPriceSources(priceSources);
      //  Free RAM
      priceSources.length = 0;
      currTokensDate.length = 0;
      currentTokenDataMap.clear();
    }

    if (missingPriceTokens.length > 0) {
      const tokensData = getTokensData({ tokens: missingPriceTokens });
      missingPriceTokens.length = 0;
      const sources = await getCoingeckoSources(networkId, tokensData);
      await cache.setTokenPriceSources(sources);
    }
  };
  return {
    executor,
    id: `${walletTokensPlatformId}-${networkId}`,
    labels: ['coingecko'],
  };
}
