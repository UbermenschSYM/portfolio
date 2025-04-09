import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

export type RenzoContractConfig = {
  address: Address;
  assetName: string;
};

export type RenzoActiveStakedContractConfig = RenzoContractConfig & {
  token: Address;
};

export type RenzoStakedContractConfig = RenzoActiveStakedContractConfig & {
  hasExchangeRate: boolean;
};

export type RenzoNetworkConfig = {
  networkId: EvmNetworkIdType;
  stakedContracts: RenzoStakedContractConfig[];
  activeStakeContract: RenzoActiveStakedContractConfig;
  depositContract: RenzoContractConfig;
};
