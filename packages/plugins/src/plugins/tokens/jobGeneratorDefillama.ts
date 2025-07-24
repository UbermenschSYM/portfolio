import {
  NetworkIdType,
  UniTokenList,
  networks,
  walletTokensPlatformId,
  TokenPriceSource,
  UniTokenInfo,
} from '@sonarwatch/portfolio-core';
import axios, { AxiosResponse } from 'axios';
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

export default function jobGeneratorDefillama(networkId: NetworkIdType): Job {
  const network = networks[networkId];
  const llamaNetworkId = llamaIdByNetworkId[networkId];

  const executor = async (cache: Cache) => {
    const {
      data: { tokens: uniTokens = [] },
    } = await axios.get<UniTokenList>(network.tokenListUrl);

    if (!uniTokens.length) return;

    const missingPriceTokens: UniTokenInfo[] = [];
    while (uniTokens.length !== 0) {
      const currTokensDate = uniTokens.splice(0, MAX_TOKENS_PER_CALL);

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
      uniTokens.length = 0; // Free some moar RAM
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
