import { getAddress, MulticallResponse, ReadContractReturnType } from 'viem';
import request from 'graphql-request';
import BigNumber from 'bignumber.js';
import { EvmNetworkIdType, TokenPriceSource } from '@sonarwatch/portfolio-core';
import {
  GraphPool,
  GraphPoolsQueryVariables,
  PoolAndPosition,
  PoolInfo,
  PositionData,
} from './types';
import { EvmClient } from '../../utils/clients/types';
import {
  feeGrowthGlobal0X128Abi,
  feeGrowthGlobal1X128Abi,
  slot0Abi,
  ticksAbi,
} from './abis';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import { MIN_POOL_TVL, POOLS_QUERY } from './constants';
import { V3PoolInfo } from '../kittenswap/types';
import { Cache } from '../../Cache';
import getSourceWeight from '../../utils/misc/getSourceWeight';

export async function getPositionsData(
  poolAndPositions: PoolAndPosition[],
  client: EvmClient
): Promise<PositionData[]> {
  if (poolAndPositions.length === 0) return [];

  const results = await client.multicall({
    contracts: poolAndPositions.flatMap((pos) => [
      {
        address: pos.poolAddress,
        abi: slot0Abi,
        functionName: 'slot0',
      } as const,
      {
        address: pos.poolAddress,
        abi: feeGrowthGlobal0X128Abi,
        functionName: 'feeGrowthGlobal0X128',
      } as const,
      {
        address: pos.poolAddress,
        abi: feeGrowthGlobal1X128Abi,
        functionName: 'feeGrowthGlobal1X128',
      } as const,
      {
        address: pos.poolAddress,
        abi: ticksAbi,
        functionName: 'ticks',
        args: [pos.userPosition.tickLower],
      } as const,
      {
        address: pos.poolAddress,
        abi: ticksAbi,
        functionName: 'ticks',
        args: [pos.userPosition.tickUpper],
      } as const,
    ]),
  });

  const positionsData: PositionData[] = [];

  for (let i = 0; i < poolAndPositions.length; i++) {
    const baseIndex = i * 5; // 5 calls per position
    const poolAndPosition = poolAndPositions[i];
    const { poolAddress, userPosition } = poolAndPosition;

    const slot0Result = results[baseIndex] as MulticallResponse<
      ReadContractReturnType<typeof slot0Abi, 'slot0'>
    >;
    const feeGrowth0Result = results[baseIndex + 1] as MulticallResponse<
      ReadContractReturnType<
        typeof feeGrowthGlobal0X128Abi,
        'feeGrowthGlobal0X128'
      >
    >;
    const feeGrowth1Result = results[baseIndex + 2] as MulticallResponse<
      ReadContractReturnType<
        typeof feeGrowthGlobal1X128Abi,
        'feeGrowthGlobal1X128'
      >
    >;
    const tickLowerResult = results[baseIndex + 3] as MulticallResponse<
      ReadContractReturnType<typeof ticksAbi, 'ticks'>
    >;
    const tickUpperResult = results[baseIndex + 4] as MulticallResponse<
      ReadContractReturnType<typeof ticksAbi, 'ticks'>
    >;

    if (
      !isSuccessful(slot0Result) ||
      !isSuccessful(feeGrowth0Result) ||
      !isSuccessful(feeGrowth1Result) ||
      !isSuccessful(tickLowerResult) ||
      !isSuccessful(tickUpperResult)
    ) {
      continue;
    }

    const poolInfo: PoolInfo = {
      id: poolAddress,
      slot0: {
        sqrtPriceX96: slot0Result.result[0].toString(),
        tick: Number(slot0Result.result[1]),
        observationIndex: Number(slot0Result.result[2]),
        observationCardinality: Number(slot0Result.result[3]),
        observationCardinalityNext: Number(slot0Result.result[4]),
        feeProtocol: Number(slot0Result.result[5]),
        unlocked: slot0Result.result[6],
      },
      fees: {
        zeroX: feeGrowth0Result.result,
        oneX: feeGrowth1Result.result,
      },
    };

    const positionData: PositionData = {
      poolAddress,
      poolInfo,
      userPosition,
      ticks: {
        lower: {
          liquidityGross: tickLowerResult.result[0],
          liquidityNet: tickLowerResult.result[1],
          feeGrowthOutside0X128: tickLowerResult.result[2],
          feeGrowthOutside1X128: tickLowerResult.result[3],
          tickCumulativeOutside: tickLowerResult.result[4],
          secondsPerLiquidityOutsideX128: tickLowerResult.result[5],
          secondsOutside: tickLowerResult.result[6],
          initialized: tickLowerResult.result[7],
        },
        upper: {
          liquidityGross: tickUpperResult.result[0],
          liquidityNet: tickUpperResult.result[1],
          feeGrowthOutside0X128: tickUpperResult.result[2],
          feeGrowthOutside1X128: tickUpperResult.result[3],
          tickCumulativeOutside: tickUpperResult.result[4],
          secondsPerLiquidityOutsideX128: tickUpperResult.result[5],
          secondsOutside: tickUpperResult.result[6],
          initialized: tickUpperResult.result[7],
        },
      },
    };

    positionsData.push(positionData);
  }

  return positionsData;
}

/**
 * Fixed-point arithmetic constants used in Uniswap V3 calculations
 * Q128 is used as the denominator for fee calculations (2^128)
 * Q256 is used for modulo arithmetic in fee growth accumulators (2^256)
 */
const Q128 = 2n ** 128n;
const Q256 = 2n ** 256n;

/**
 * calculate the rewards amounts for a given position
 * based of llamafolio
 * https://github.com/llamafolio/llamafolio-api/blob/bf669cbaf424a7694954d151e39e143d28ff2e35/src/adapters/uniswap-v3/common/pools.ts#L347
 * @param position
 */
export function getRewardAmountsFromPosition(
  position: PositionData
): [bigint, bigint] {
  const feeGrowthGlobal0 = position.poolInfo.fees.zeroX;
  const feeGrowthGlobal1 = position.poolInfo.fees.oneX;
  const feeGrowth0Low = position.ticks.lower.feeGrowthOutside0X128;
  const feeGrowth1Low = position.ticks.lower.feeGrowthOutside1X128;
  const feeGrowth0Hi = position.ticks.upper.feeGrowthOutside0X128;
  const feeGrowth1Hi = position.ticks.upper.feeGrowthOutside1X128;
  const feeGrowthInside0 = position.userPosition.feeGrowthInside0LastX128;
  const feeGrowthInside1 = position.userPosition.feeGrowthInside1LastX128;
  const tickCurrent = position.poolInfo.slot0.tick;
  const { liquidity, tickLower, tickUpper } = position.userPosition;

  let tickLowerFeeGrowthBelow0 = 0n;
  let tickLowerFeeGrowthBelow1 = 0n;
  let tickUpperFeeGrowthAbove0 = 0n;
  let tickUpperFeeGrowthAbove1 = 0n;

  if (tickCurrent >= tickUpper) {
    tickUpperFeeGrowthAbove0 = subIn256(feeGrowthGlobal0, feeGrowth0Hi);
    tickUpperFeeGrowthAbove1 = subIn256(feeGrowthGlobal1, feeGrowth1Hi);
  } else {
    tickUpperFeeGrowthAbove0 = feeGrowth0Hi;
    tickUpperFeeGrowthAbove1 = feeGrowth1Hi;
  }

  if (tickCurrent >= tickLower) {
    tickLowerFeeGrowthBelow0 = feeGrowth0Low;
    tickLowerFeeGrowthBelow1 = feeGrowth1Low;
  } else {
    tickLowerFeeGrowthBelow0 = subIn256(feeGrowthGlobal0, feeGrowth0Low);
    tickLowerFeeGrowthBelow1 = subIn256(feeGrowthGlobal1, feeGrowth1Low);
  }

  const feeGrowthInsideTicks0 = subIn256(
    subIn256(feeGrowthGlobal0, tickLowerFeeGrowthBelow0),
    tickUpperFeeGrowthAbove0
  );
  const feeGrowthInsideTicks1 = subIn256(
    subIn256(feeGrowthGlobal1, tickLowerFeeGrowthBelow1),
    tickUpperFeeGrowthAbove1
  );

  const uncollectedFees0 =
    (liquidity * subIn256(feeGrowthInsideTicks0, feeGrowthInside0)) / Q128;
  const uncollectedFees1 =
    (liquidity * subIn256(feeGrowthInsideTicks1, feeGrowthInside1)) / Q128;

  return [uncollectedFees0, uncollectedFees1];
}

/**
 * Performs subtraction in modulo 2^256 arithmetic
 *
 * This function is used to handle the wrap-around behavior of fee growth accumulators
 * in Uniswap V3, which are stored as Q128.128 fixed-point numbers. When these numbers
 * exceed 2^256, they wrap around to 0 and start counting up again.
 *
 * @param x - The minuend (the number to subtract from)
 * @param y - The subtrahend (the number to subtract)
 * @returns The result of (x - y) in modulo 2^256 arithmetic
 *
 * @example
 * // Regular subtraction
 * subIn256(10n, 5n) // Returns 5n
 *
 * // Handling wrap-around
 * subIn256(5n, 10n) // Returns (2^256 - 5n)
 */
function subIn256(x: bigint, y: bigint) {
  const difference = x - y;

  if (difference < 0n) {
    return Q256 + difference;
  }

  return difference;
}

export async function fetchPools(endpoint: string): Promise<GraphPool[]> {
  const PAGE_SIZE = 1_000;
  const allPools: GraphPool[] = [];

  let skip = 0;
  let responseSize = 0;

  do {
    const variables: GraphPoolsQueryVariables = {
      first: PAGE_SIZE,
      skip,
      minTvl: MIN_POOL_TVL,
    };

    const response: { pools: GraphPool[] } = await request(
      endpoint,
      POOLS_QUERY,
      variables
    );

    const { pools } = response;
    allPools.push(...pools);

    responseSize = pools.length;
    skip += PAGE_SIZE;
  } while (responseSize === PAGE_SIZE);

  return allPools;
}

export function calculateTotalTVL(
  token0Price: number | string,
  lockedToken0Amount: string,
  token1Price: number | string,
  lockedToken1Amount: string
): BigNumber {
  const tvlToken0 = new BigNumber(token0Price).times(lockedToken0Amount);
  const tvlToken1 = new BigNumber(token1Price).times(lockedToken1Amount);
  return tvlToken0.plus(tvlToken1);
}

export async function getV3PoolTokenPrices(
  cache: Cache,
  networkId: EvmNetworkIdType,
  platformId: string,
  pools: GraphPool[] | V3PoolInfo[]
) {
  const uniqueTokens = new Set(
    pools.flatMap((p) => [getAddress(p.token0.id), getAddress(p.token1.id)])
  );

  const priceMap = await cache.getTokenPricesAsMap(uniqueTokens, networkId);

  const priceSources: TokenPriceSource[] = [];
  const timestamp = Date.now();

  for (const pool of pools) {
    const { token0, token1 } = pool;
    const addr0 = getAddress(token0.id);
    const addr1 = getAddress(token1.id);
    const tp0 = priceMap.get(addr0);
    const tp1 = priceMap.get(addr1);

    // Need exactly one side priced to solve the other.
    if ((tp0 && tp1) || (!tp0 && !tp1)) continue;

    const decimals0 = Number(token0.decimals);
    const decimals1 = Number(token1.decimals);
    if (!Number.isFinite(decimals0) || !Number.isFinite(decimals1)) {
      // skip pools with invalid metadata
      continue;
    }

    // calculate token1 price from token0
    if (tp0 && !tp1) {
      const poolPrice0 = new BigNumber(pool.token0Price);
      if (poolPrice0.isZero()) continue;

      const price1 = new BigNumber(tp0.price)
        .times(poolPrice0) // token1 per token0
        .toNumber();

      const totalTVL = calculateTotalTVL(
        tp0.price,
        pool.totalValueLockedToken0,
        price1,
        pool.totalValueLockedToken1
      );

      if (totalTVL.lt(MIN_POOL_TVL)) continue;

      priceSources.push({
        id: platformId,
        networkId,
        platformId,
        address: addr1,
        price: price1,
        decimals: decimals1,
        timestamp,
        weight: getSourceWeight(totalTVL),
      });
    }

    // calculate token0 price from token1
    if (!tp0 && tp1) {
      const poolPrice1 = new BigNumber(pool.token1Price);
      if (poolPrice1.isZero()) continue;

      const price0 = new BigNumber(tp1.price)
        .times(poolPrice1) // token0 per token1
        .toNumber();

      // the tvl from the graph can be wrong so we recalculate it
      const totalTVL = calculateTotalTVL(
        price0,
        pool.totalValueLockedToken0,
        tp1.price,
        pool.totalValueLockedToken1
      );

      if (totalTVL.lt(MIN_POOL_TVL)) continue;

      priceSources.push({
        id: platformId,
        networkId,
        platformId,
        address: addr0,
        price: price0,
        decimals: decimals0,
        timestamp,
        weight: getSourceWeight(totalTVL),
      });
    }
  }

  if (priceSources.length === 0) return;

  await cache.setTokenPriceSources(priceSources);
}
