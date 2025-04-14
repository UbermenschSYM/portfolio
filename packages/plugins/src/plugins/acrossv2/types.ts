import { Address } from 'viem';

export type LiquidityPool = {
  inputToken: { id: string };
};

export type LiquidityPoolInfos = {
  token: Address;
  pool: Address;
};
