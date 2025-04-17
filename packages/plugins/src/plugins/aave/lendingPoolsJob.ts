import 'reflect-metadata';
import {
  borrowLendRatesPrefix,
  EvmNetworkIdType,
  formatTokenAddress,
} from '@sonarwatch/portfolio-core';
import { formatReservesAndIncentives } from '@aave/math-utils-v2';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { lendingPoolsPrefix } from './constants';
import {
  getRates,
  getTokenPriceSourceFromReserve,
  getUiProviders,
} from './helpers';
import { LendingConfig, LendingData } from './types';

const getLendingPoolJob = (
  platformId: string,
  lendingConfigs: Map<EvmNetworkIdType, LendingConfig[]>
): Job => {
  const executor: JobExecutor = async (cache: Cache) => {
    const lendingConfigsArray = Array.from(lendingConfigs.values()).flat();

    const currentTimestamp = Math.round(Date.now() / 1000);
    for (let i = 0; i < lendingConfigsArray.length; i++) {
      const lendingConfig = lendingConfigsArray[i];
      if (!lendingConfig) continue;

      const { lendingPoolAddressProvider, chainId, networkId, elementName } =
        lendingConfig;

      const { poolDataProvider, incentiveDataProvider } = getUiProviders(
        networkId,
        lendingConfig
      );

      if (!poolDataProvider || !incentiveDataProvider) continue;

      // If it fails, this is probably because of a contract upgrade.
      // Make sure contracts in ./constants.ts are up-to-date.
      const reserves = await poolDataProvider.getReservesHumanized({
        lendingPoolAddressProvider,
      });

      const reservesArray = reserves.reservesData;
      const { baseCurrencyData } = reserves;
      const { marketReferenceCurrencyDecimals } = baseCurrencyData;
      const marketReferencePriceInUsd =
        baseCurrencyData.marketReferenceCurrencyPriceInUsd;
      const reserveIncentives =
        await incentiveDataProvider.getReservesIncentivesDataHumanized({
          lendingPoolAddressProvider,
        });
      const formattedReserves = formatReservesAndIncentives({
        reserves: reservesArray,
        currentTimestamp,
        marketReferenceCurrencyDecimals,
        marketReferencePriceInUsd,
        reserveIncentives,
      });

      // Borrow Lend Rates
      for (const formattedReserve of formattedReserves) {
        const tokenAddress = formatTokenAddress(
          formattedReserve.underlyingAsset,
          networkId
        );
        const rate = getRates(
          tokenAddress,
          platformId,
          formattedReserve,
          elementName ?? ''
        );

        await cache.setItem(`${elementName?.trim()}-${tokenAddress}`, rate, {
          prefix: borrowLendRatesPrefix,
          networkId,
        });
      }

      const lendingData: LendingData = {
        lendingPoolAddressProvider,
        chainId,
        networkId,
        currentTimestamp,
        reserveIncentives,
        formattedReserves,
        marketReferencePriceInUsd,
        marketReferenceCurrencyDecimals,
      };
      await cache.setItem(lendingPoolAddressProvider, lendingData, {
        prefix: lendingPoolsPrefix,
        networkId,
      });

      const underlyingAssetPrices = await cache.getTokenPrices(
        lendingData.formattedReserves.map((r) => r.underlyingAsset),
        networkId
      );
      for (let j = 0; j < lendingData.formattedReserves.length; j++) {
        const formattedReserve = lendingData.formattedReserves[j];

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const aTokenAddress = (formattedReserve as any).aTokenAddress as string;
        if (!aTokenAddress) continue;

        const underlyingAssetPrice = underlyingAssetPrices[j];
        if (!underlyingAssetPrice) continue;

        const source = getTokenPriceSourceFromReserve(
          aTokenAddress,
          networkId,
          platformId,
          formattedReserve,
          underlyingAssetPrice,
          elementName ?? ''
        );
        await cache.setTokenPriceSource(source);
      }
    }
  };

  return {
    id: `${platformId}-lending-pools`,
    executor,
    labels: ['normal'],
  };
};

export default getLendingPoolJob;
