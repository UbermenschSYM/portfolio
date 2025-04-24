import { Address } from 'viem';

export type TheGraphSushiV3Pair = {
  id: string;
  token0Price: string;
  token1Price: string;
  liquidity: string;
  token0: {
    id: string;
    totalSupply: string;
    decimals: string;
  };
  token1: {
    id: string;
    totalSupply: string;
    decimals: string;
  };
};

export type FarmingPool = {
  pid: number;
  masterChefAddress: Address;
  lpToken: Address;
  rewarder?: Address;
};

export type TokenConversion = {
  address: Address;
  conversionRate: string;
};

export type SushiTokenPriceMap = {
  [key: string]: number;
};
