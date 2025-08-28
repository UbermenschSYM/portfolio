import { Address } from 'viem';

export type DepositPositionResponse = {
  incentiveTokens: {
    contractAddress: Address;
    chainId: number;
    rawAmount: string;
  }[];
  positions: {
    depositToken: {
      contractAddress: Address;
      chainId: number;
      rawAmount: string;
    };
  }[];
};
