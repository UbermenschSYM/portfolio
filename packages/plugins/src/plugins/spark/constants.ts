import {
  EvmNetworkIdType,
  NetworkId,
  networks,
} from '@sonarwatch/portfolio-core';
import { Address } from 'viem';
import { LendingConfig as AaveLendingConfig } from '../aave/types';

export const PLATFORM_ID = 'spark';
export const ETHEREUM_NETWORK_ID = NetworkId.ethereum;
const ETHEREUM_NETWORK = networks[ETHEREUM_NETWORK_ID];

export const SPARK_YIELD_POOLS_KEY = 'spark-yield-pools';

export const LENDING_TOKEN_TRACKER_ADDRESS: Address =
  '0xf705d2b7e92b3f38e6ae7afadaa2fee110fe5914';

export const YIELD_ADDRESSES: Address[] = [
  '0xbc65ad17c5c0a2a4d159fa5a503f4992c7b545fe',
  '0x29bd15f2c80f2807c29d2428aa835f2be1098a62',
];

export const CONVERSION_RATE_DIVISOR = 1e18;

export const LENDING_CONFIGS: Map<EvmNetworkIdType, AaveLendingConfig[]> =
  new Map([
    [
      ETHEREUM_NETWORK_ID,
      [
        {
          chainId: ETHEREUM_NETWORK.chainId,
          networkId: ETHEREUM_NETWORK_ID,
          elementName: undefined,
          lendingPoolAddressProvider:
            '0x02C3eA4e34C0cBd694D2adFa2c690EECbC1793eE',
          uiIncentiveDataProviderAddress:
            '0xA7F8A757C4f7696c015B595F51B2901AC0121B18',
          uiPoolDataProviderAddress:
            '0xF028c2F4b19898718fD0F77b9b881CbfdAa5e8Bb',
          version: 2,
        },
      ],
    ],
  ]);
