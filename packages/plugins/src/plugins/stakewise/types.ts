import { Address } from 'viem';

export interface StakewiseVaultResponse {
  id: string;
  displayName: string;
}
export interface StakewiseGraphVault {
  address: Address;
  name: string;
}

export type StakewiseVault = {
  toAssetConversionRate: string;
  address: Address;
  name: string;
};

export type LeverageStrategyPosition = {
  id: string;
  osTokenShares: string;
  user: string;
  proxy: string;
  vault: { id: string };
};

export type LeveragePositionsByOwnerRecord = Record<
  Address,
  LeverageStrategyPosition[]
>;
