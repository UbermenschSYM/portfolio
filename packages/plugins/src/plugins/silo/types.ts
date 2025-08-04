import BigNumber from 'bignumber.js';
import { Address, ReadContractReturnType } from 'viem';
import { poolAbi } from './abis';

export type SiloPoolV1 = {
  address: Address;
  vault: Address;
  category: 'lend' | 'borrow';
  asset: string;
  underlyingAsset?: string;
  conversionRate?: BigNumber;
};

export type SiloVaultsResponseV1 = {
  silos: {
    id: string;
    totalValueLockedUSD: string;
    totalBorrowBalanceUSD: string;
    totalDepositBalanceUSD: string;
    market: {
      dToken: {
        id: string;
      };
      spToken: {
        id: string;
      };
      sToken: {
        id: string;
      };
    }[];
  }[];
  tokens: {
    id: string;
  }[];
};

export type AssetsWithStateResult = ReadContractReturnType<
  typeof poolAbi,
  'getAssetsWithState'
>;

export type SiloMarketResponseV2 = {
  silos: SiloMarketV2[];
};

export type SiloMarketV2 = {
  id: string;
  market1: { id: string; balance: string };
  market2: { id: string; balance: string };
  asset1: { id: string };
  asset2: { id: string };
};
