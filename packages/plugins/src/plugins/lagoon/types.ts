import BigNumber from 'bignumber.js';
import { Address } from 'viem';

export type InitializedVaultsResponse = {
  initializeds: {
    vault: Address;
  }[];
};

export type LagoonVaultAppToken = {
  appTokenAddress: Address;
  underlyingAsset: Address;
  conversionRate: BigNumber;
};
