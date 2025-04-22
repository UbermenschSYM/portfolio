import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import {
  CACHE_KEY_OUSG_CONVERSION,
  CACHE_KEY_USDY_CONVERSION,
  CACHE_KEY_USDY_SUBSCRIPTIONS,
  configsMap,
  platformId,
} from './constants';
import { getBalances } from '../../utils/evm/getBalances';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { DepositsByAddress } from './types';

const PLATFORM_ID = platformId;
export function getPositionsFetcher(networkId: EvmNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);
    const config = configsMap.get(networkId);
    if (!config) {
      throw new Error(`No configuration found for network ${networkId}`);
    }

    const depositsByAddress = await cache.getItem<DepositsByAddress>(
      CACHE_KEY_USDY_SUBSCRIPTIONS,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );

    const [ousgBalance, rousgBalance, rusdyBalance] = await getBalances(
      ownerAddress,
      [config.ousgToken, config.rousgToken, config.rusdyToken],
      networkId
    );

    if (
      !ousgBalance &&
      !rousgBalance &&
      !rusdyBalance &&
      !depositsByAddress?.[ownerAddress]
    )
      return [];

    const registry = new ElementRegistry(networkId, platformId);

    registry
      .addElementMultiple({
        label: 'Staked',
      })
      .addAsset({
        address: config.ousgToken,
        amount: ousgBalance?.toString() || '0',
      });

    registry
      .addElementMultiple({
        label: 'Deposit',
        name: 'USDY Subscription',
      })
      .addAsset({
        address: config.usdcAddress,
        amount: depositsByAddress?.[ownerAddress] || '0',
      });

    if (rusdyBalance) {
      const conversionRate = await cache.getItem<string>(
        CACHE_KEY_USDY_CONVERSION,
        {
          networkId,
          prefix: PLATFORM_ID,
        }
      );

      const balanceInUsdy =
        (rusdyBalance * BigInt(conversionRate || 0)) / ethFactorBigInt;

      registry
        .addElementMultiple({
          label: 'Yield',
          name: 'rUSDY',
        })
        .addAsset({
          address: config.usdyToken,
          amount: balanceInUsdy.toString(),
        });
    }

    if (rousgBalance) {
      const conversionRate = await cache.getItem<string>(
        CACHE_KEY_OUSG_CONVERSION,
        {
          networkId,
          prefix: PLATFORM_ID,
        }
      );

      const balanceInOusg =
        (rousgBalance * BigInt(conversionRate || 0)) / ethFactorBigInt;

      registry
        .addElementMultiple({
          label: 'Yield',
          name: 'rOUSG',
        })
        .addAsset({
          address: config.ousgToken,
          amount: balanceInOusg.toString(),
        });
    }

    return registry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-positions`,
    networkId,
    executor,
  };
}
