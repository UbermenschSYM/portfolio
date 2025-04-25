import {
  EvmNetworkIdType,
  TokenPriceSource,
  UniTokenInfo,
} from '@sonarwatch/portfolio-core';
import { Address, ContractFunctionConfig, getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import {
  buildTokenMetaDataItems,
  formatPendleAssetsToPriceSources,
  getMarkets,
} from './helpers';
import {
  MARKETS_CACHE_KEY,
  platformId,
  REWARD_ASSETS_PREFIX,
  YT_UNDERLYING_PREFIX,
} from './constants';
import { PendleAsset } from './types';
import { rewardTokensAbi } from './abi';
import { getEvmClient } from '../../utils/clients';
import { tokenListInfoPrefix } from '../tokens/constants';

const PLATFORM_ID = platformId;

export default function getMarketsJob(networkId: EvmNetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const markets = await getMarkets(networkId);
    const client = getEvmClient(networkId);

    const priceSources: TokenPriceSource[] = [];
    const metadataTokens: UniTokenInfo[] = [];
    const ptAssets = new Map<Address, PendleAsset>();
    const ytAssets = new Map<Address, PendleAsset>();
    const syAssets = new Map<Address, PendleAsset>();
    const lpAssets = new Map<Address, PendleAsset>();

    for (const market of markets) {
      const pricingAndMetdataAssets = [
        market.underlyingAsset,
        market.accountingAsset,
        market.basePricingAsset,
        market.pt,
        market.yt,
        market.sy,
        market.lp,
      ];

      priceSources.push(
        ...formatPendleAssetsToPriceSources(
          pricingAndMetdataAssets,
          networkId,
          market.liquidity.usd
        )
      );
      metadataTokens.push(
        ...buildTokenMetaDataItems(pricingAndMetdataAssets, networkId)
      );

      ptAssets.set(getAddress(market.pt.address), market.pt);
      ytAssets.set(getAddress(market.yt.address), market.yt);
      syAssets.set(getAddress(market.sy.address), market.sy);
      lpAssets.set(getAddress(market.lp.address), market.lp);

      await cache.setItem<PendleAsset>(
        getAddress(market.yt.address),
        market.underlyingAsset,
        {
          prefix: YT_UNDERLYING_PREFIX,
          networkId,
        }
      );
    }

    const rewardBearingAssets: [Address, PendleAsset][] = [
      ...ytAssets,
      ...syAssets,
      ...lpAssets,
    ];

    const allBalanceAssets: [Address, PendleAsset][] = [
      ...rewardBearingAssets,
      ...ptAssets,
    ];

    await cache.setTokenPriceSources(priceSources);
    await cache.setItems<UniTokenInfo>(
      metadataTokens.map((token) => ({
        key: token.address,
        value: token,
      })),
      {
        prefix: tokenListInfoPrefix,
        networkId,
      }
    );

    await cache.setItem<PendleAsset[]>(
      MARKETS_CACHE_KEY,
      allBalanceAssets.map(([, asset]) => asset),
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );

    const rewardResults = await client.multicall({
      contracts: rewardBearingAssets.map<
        ContractFunctionConfig<typeof rewardTokensAbi>
      >(([address]) => ({
        abi: rewardTokensAbi,
        address,
        functionName: 'getRewardTokens',
      })),
    });

    for (const [i, [address]] of rewardBearingAssets.entries()) {
      const result = rewardResults[i];
      if (result.status === 'failure' || result.result.length === 0) continue;

      await cache.setItem<readonly Address[]>(address, result.result, {
        prefix: REWARD_ASSETS_PREFIX,
        networkId,
      });
    }
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-markets`,
    executor,
    labels: ['normal'],
  };
}
