import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

export type AnkrStakedContractConfig = {
  address: Address;
  token: Address;
};

export type AnkrANKRStakedContractConfig = AnkrStakedContractConfig & {
  validator: Address;
};

export type AnkrNetworkConfig = {
  networkId: EvmNetworkIdType;
  v2StakedContracts: AnkrStakedContractConfig[];
  ethStakedContract: AnkrStakedContractConfig;
  ankrStakedContract: AnkrANKRStakedContractConfig;
};
