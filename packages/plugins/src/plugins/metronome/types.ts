import { Address } from 'viem';

export type UnderlyingInfo = {
  address: Address;
  decimals?: number;
  underlyingTokenAddress?: Address; // Some tokens are not directly the main underlying token, and have another layer
  pricePerShare?: string;
};

export type MetronomeMarket = {
  marketAddress: Address; // The address of the deposit or debt token contract
  underlying: UnderlyingInfo;
  category: 'lend' | 'borrow';
};
