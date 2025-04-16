import { Address, getAddress } from 'viem';
import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import {
  MARKETS_CACHE_KEY,
  platformId,
  REWARD_ASSETS_PREFIX,
  YT_UNDERLYING_PREFIX,
} from './constants';
import { Cache } from '../../Cache';
import { getBalances } from '../../utils/evm/getBalances';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { PendleAsset } from './types';
import { getRewards, mapAssetTypeToLabel } from './helpers';
import { zeroBigNumber } from '../../utils/misc/constants';

export function getPositionsFetcher(networkId: EvmNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);

    const balanceAssets = await cache.getItem<PendleAsset[]>(
      MARKETS_CACHE_KEY,
      {
        networkId,
        prefix: platformId,
      }
    );

    if (!balanceAssets || !balanceAssets.length) {
      throw new Error(
        `No assets found for network ${networkId}, please check cache`
      );
    }

    const tokenAddresses = balanceAssets.map((asset) =>
      getAddress(asset.address)
    );
    const assetsWithRewards = balanceAssets.filter(
      (asset) => asset.baseType !== 'PT'
    );

    const [balances, { rewardAssetMap, ytInterestMap }] = await Promise.all([
      getBalances(ownerAddress, tokenAddresses, networkId),
      getRewards(ownerAddress, assetsWithRewards, networkId),
    ]);

    if (
      balances.every((balance) => balance === null) &&
      // maps are only populated when values are not zero
      [...rewardAssetMap.keys()].length < 1 &&
      [...ytInterestMap.keys()].length < 1
    ) {
      return [];
    }

    const registry = new ElementRegistry(networkId, platformId);

    await Promise.all(
      balanceAssets.map(async (pendleAsset, index) => {
        const balance = balances[index];
        const assetAddress = getAddress(pendleAsset.address);
        const rewards = rewardAssetMap.get(assetAddress);
        const ytInterest = ytInterestMap.get(assetAddress);

        if (!balance && !rewards && !ytInterest) return;

        const element = registry
          .addElementLiquidity({
            label: mapAssetTypeToLabel(pendleAsset.baseType),
            name: pendleAsset.simpleName || pendleAsset.name, // simple names are abit more descriptive
          })
          .addLiquidity();

        element.addAsset({
          address: assetAddress,
          amount: balance?.toString() || zeroBigNumber,
        });

        if (!rewards && !ytInterest) return;

        if (ytInterest) {
          const underlyingAsset = await cache.getItem<PendleAsset>(
            assetAddress,
            {
              prefix: YT_UNDERLYING_PREFIX,
              networkId,
            }
          );
          if (underlyingAsset) {
            element.addRewardAsset({
              address: getAddress(underlyingAsset.address),
              amount: ytInterest.toString(),
            });
          }
        }

        if (!rewards) return;

        const rewardAssetAddresses = await cache.getItem<Address[]>(
          assetAddress,
          {
            prefix: REWARD_ASSETS_PREFIX,
            networkId,
          }
        );

        if (!rewardAssetAddresses || rewardAssetAddresses.length === 0) return;

        rewards.forEach((reward, ytRewardIndex) => {
          element.addRewardAsset({
            address: rewardAssetAddresses[ytRewardIndex],
            amount: reward.toString(),
          });
        });
      })
    );

    return registry.getElements(cache);
  };

  return {
    id: `${platformId}-${networkId}-positions`,
    networkId,
    executor,
  };
}
