import BigNumber from 'bignumber.js';
import { Address } from 'viem';

export type Slot0 = [
  bigint, // sqrtPriceX96
  number, // tick
  number, // observationIndex
  number, // observationCardinality
  number, // observationCardinalityNext
  boolean // unlocked
];

export type V3PoolInfo = {
  poolAddress: Address;
  slot0: Slot0;
  token0: { id: Address; decimals: number };
  token1: { id: Address; decimals: number };
  token0Price: BigNumber;
  token1Price: BigNumber;
  /* 
    totalValueLockedToken0 and totalValueLockedToken1 are the balance of each token not the value.
    Keeping the variable names as is so they are consistent with the V3 subgraphs. This way we can
    reuse the same code more easily.
  */
  totalValueLockedToken0: string;
  totalValueLockedToken1: string;
};

export type TickStruct = [
  bigint, // liquidityGross
  bigint, // liquidityNet
  bigint, // stakedLiquidityNet
  bigint, // feeGrowthOutside0X128
  bigint, // feeGrowthOutside1X128
  bigint, // rewardGrowthOutsideX128
  bigint, // tickCumulativeOutside
  bigint, // secondsPerLiquidityOutsideX128
  number, // secondsOutside
  boolean // initialized
];
