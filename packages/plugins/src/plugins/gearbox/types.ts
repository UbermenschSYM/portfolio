import { Address } from 'viem';

type MerkleClaimEntry = {
  index: number;
  amount: string;
  proof: string[];
};

export type MerkleTree = {
  merkleRoot: string;
  toBlock: number;
  tokenTotal: string;
  claims: Record<string, MerkleClaimEntry>;
};

export type CreditManagerInfo = {
  address: Address;
  underlyingBorrowToken: Address;
  collateralTokens?: { collateralToken: Address }[];
};

export type CreditData = {
  creditAccounts: Address[];
  creditAccountsToCreditManager: Record<`0x${string}`, CreditManagerInfo>;
};

export type V1PoolInfo = {
  poolAddress: Address;
  dieselToken: Address;
  dieselRate: string;
  underlyingToken: Address;
};

export type EnrichedFarmingPool = {
  poolAddress: Address;
  stakingToken: Address;
  name: string;
  rewardsToken: Address;
  underlyingAsset: Address;
  conversionRate: string; // Result of convertToAssets(1e18)
};

export type EnrichedYieldPool = {
  poolAddress: Address;
  name: string;
  asset: Address;
  conversionRate: string; // convertToAssets(1e18)
};

export type CreditAccountInfoResponse = [
  bigint,
  bigint,
  bigint,
  bigint,
  bigint,
  number,
  bigint,
  Address
];
