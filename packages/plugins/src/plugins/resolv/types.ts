import { Address } from 'viem';

export type StakedResolvAppTokens = {
  appTokenAddress: Address;
  underlyingAsset: Address;
  rewardToken: Address;
};
