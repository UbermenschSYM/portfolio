import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Abi, Address } from 'viem';
import { EvmClient } from '../../utils/clients/types';

export type PoolInfo = {
  id: Address;
  slot0: {
    sqrtPriceX96: string;
    tick: number;
    observationIndex: number;
    observationCardinality: number;
    observationCardinalityNext: number;
    feeProtocol?: number;
    unlocked: boolean;
  };
  fees: {
    zeroX: bigint;
    oneX: bigint;
  };
};

export type Position = {
  nonce: bigint;
  operator: Address;
  token0: Address;
  token1: Address;
  fee: number;
  tickLower: number;
  tickUpper: number;
  liquidity: bigint;
  feeGrowthInside0LastX128: bigint;
  feeGrowthInside1LastX128: bigint;
  tokensOwed0: bigint;
  tokensOwed1: bigint;
};

export type Tick = {
  liquidityGross: bigint;
  liquidityNet: bigint;
  feeGrowthOutside0X128: bigint;
  feeGrowthOutside1X128: bigint;
  tickCumulativeOutside: bigint;
  secondsPerLiquidityOutsideX128: bigint;
  secondsOutside: number;
  initialized: boolean;
};

export type PositionData = {
  userPosition: Position;
  poolAddress: Address;
  poolInfo: PoolInfo;
  ticks: {
    lower: Tick;
    upper: Tick;
  };
};

export type PoolAndPosition = Pick<
  PositionData,
  'userPosition' | 'poolAddress'
>;

export type UniswapNetworkConfig = {
  networkId: EvmNetworkIdType;
  positionManager: Address;
  factory: Address;
  getPoolsAbi: Abi;
  getPositionsData: (
    poolAndPositions: PoolAndPosition[],
    client: EvmClient
  ) => Promise<PositionData[]>;
  subgraphUrl?: string;
};

export type GraphPoolsQueryVariables = {
  first: number;
  skip: number;
  minTvl: number;
};

export type GraphToken = { id: string; decimals: string };
export type GraphPool = {
  id: string;
  token0Price: string;
  token1Price: string;
  token0: GraphToken;
  token1: GraphToken;
  totalValueLockedUSD: string;
  totalValueLockedToken0: string;
  totalValueLockedToken1: string;
};
