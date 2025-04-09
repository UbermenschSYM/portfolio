import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

export type AnkrStakedContractConfig = {
  address: Address;
  tokenName: string;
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
