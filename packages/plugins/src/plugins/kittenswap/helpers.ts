import { Address, MulticallResponse } from 'viem';
import BigNumber from 'bignumber.js';
import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { v2PairAbi, v3PoolAbi, v3PoolFactoryAbi } from './abis';
import { getEvmClient } from '../../utils/clients';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import { Slot0, TickStruct, V3PoolInfo } from './types';
import { balanceOfErc20ABI, decimalsErc20ABI } from '../../utils/evm/erc20Abi';
import { PoolAndPosition, Position, PositionData } from '../uniswap/types';
import { EvmClient } from '../../utils/clients/types';
import { zeroBigInt } from '../../utils/misc/constants';
import { BITMAP_WORD_SIZE } from '../../utils/evm/constants';

export function buildV2RewardCalls(
  pairAddress: Address,
  ownerAddress: Address
) {
  const fn = (functionName: string, args?: unknown[]) => ({
    abi: v2PairAbi,
    address: pairAddress,
    functionName,
    ...(args ? { args } : {}),
  });

  return [
    fn('supplyIndex0', [ownerAddress]),
    fn('supplyIndex1', [ownerAddress]),
    fn('index0'),
    fn('index1'),
    fn('claimable0', [ownerAddress]),
    fn('claimable1', [ownerAddress]),
  ];
}

/**
 * This function fetches all the V3 Pools and their info from a velodrome style factory contract.
 * It returns the data in a similar shape as a uniswap v3 graph would so we can reuse the same code.
 *
 * @param networkId - The EVM network ID where the pools are deployed (e.g., mainnet, arbitrum, etc.)
 * @param poolFactory - The address of the Uniswap V3-style factory contract
 * @returns An array of V3PoolInfo objects representing each pool created by the factory
 */
export async function getV3Pools(
  networkId: EvmNetworkIdType,
  poolFactory: Address
): Promise<V3PoolInfo[]> {
  const client = getEvmClient(networkId);

  const numPools = await client.readContract({
    abi: v3PoolFactoryAbi,
    functionName: 'allPoolsLength',
    address: poolFactory,
  });

  const allPoolAddresses = (
    await client.multicall({
      contracts: Array.from({ length: Number(numPools) + 1 }, (_, i) => i).map(
        (i) =>
          ({
            address: poolFactory,
            abi: v3PoolFactoryAbi,
            functionName: 'allPools',
            args: [BigInt(i)],
          } as const)
      ),
    })
  )
    .filter(isSuccessful)
    .map((res) => res.result);

  const poolCalls = allPoolAddresses.flatMap((address) => [
    { address, abi: v3PoolAbi, functionName: 'slot0' },
    { address, abi: v3PoolAbi, functionName: 'token0' },
    { address, abi: v3PoolAbi, functionName: 'token1' },
  ]);

  const poolResults = await client.multicall({
    contracts: poolCalls,
  });

  const poolInfo = [];
  for (let i = 0; i < allPoolAddresses.length; i++) {
    const responses = poolResults.slice(i * 3, i * 3 + 3);

    const hasFailure = responses.some((res) => !isSuccessful(res));
    if (hasFailure) continue;
    const [slot0, token0, token1] = responses.map((res) => res.result) as [
      Slot0,
      Address,
      Address
    ];

    poolInfo.push({
      poolAddress: allPoolAddresses[i],
      slot0,
      token0: { id: token0 },
      token1: { id: token1 },
    });
  }

  const tokenAddresses = new Set<Address>();
  for (const { token0, token1 } of poolInfo) {
    tokenAddresses.add(token0.id);
    tokenAddresses.add(token1.id);
  }
  const uniqueTokenAddresses = Array.from(tokenAddresses);

  const tokenDecimalsResults = await client.multicall({
    contracts: uniqueTokenAddresses.map((address) => ({
      address,
      abi: decimalsErc20ABI,
      functionName: 'decimals',
    })),
  });

  const decimalsMap = new Map<Address, number>();
  for (let i = 0; i < uniqueTokenAddresses.length; i++) {
    const res = tokenDecimalsResults[i];
    if (isSuccessful(res)) {
      decimalsMap.set(uniqueTokenAddresses[i], Number(res.result));
    }
  }

  const poolInfoWithDecimals = poolInfo.map((pool) => ({
    ...pool,
    token0: { ...pool.token0, decimals: decimalsMap.get(pool.token0.id) },
    token1: { ...pool.token1, decimals: decimalsMap.get(pool.token1.id) },
  }));

  const balanceCalls = poolInfoWithDecimals.flatMap((pool) => [
    {
      address: pool.token0.id,
      abi: balanceOfErc20ABI,
      functionName: 'balanceOf',
      args: [pool.poolAddress],
    },
    {
      address: pool.token1.id,
      abi: balanceOfErc20ABI,
      functionName: 'balanceOf',
      args: [pool.poolAddress],
    },
  ]);

  const balanceResults = await client.multicall({ contracts: balanceCalls });

  const poolsWithTokenBalances = [];
  for (let i = 0; i < poolInfoWithDecimals.length; i++) {
    const token0Balance = balanceResults[i * 2] as MulticallResponse<bigint>;
    const token1Balance = balanceResults[
      i * 2 + 1
    ] as MulticallResponse<bigint>;

    if (!isSuccessful(token0Balance) || !isSuccessful(token1Balance)) continue;

    poolsWithTokenBalances.push({
      ...poolInfoWithDecimals[i],
      totalValueLockedToken0: token0Balance.result.toString(),
      totalValueLockedToken1: token1Balance.result.toString(),
    });
  }

  const Q96 = new BigNumber(2).pow(96);
  const Q192 = Q96.pow(2);

  const pools: V3PoolInfo[] = [];
  for (const pool of poolsWithTokenBalances) {
    const sqrtPriceX96 = new BigNumber(pool.slot0[0].toString());

    const token0Decimals = pool.token0.decimals;
    const token1Decimals = pool.token1.decimals;

    if (token0Decimals === undefined || token1Decimals === undefined) {
      continue;
    }

    const adjustedSqrtPrice = sqrtPriceX96;

    // Calculate raw price = sqrtPriceX96^2 / 2^192
    const priceRaw = adjustedSqrtPrice.pow(2).div(Q192);

    const decimalAdjustment = new BigNumber(10).pow(
      token0Decimals - token1Decimals
    );

    const token1Price = priceRaw.times(decimalAdjustment);
    const token0Price = new BigNumber(1).div(token1Price);

    pools.push({
      ...pool,
      token0Price,
      token1Price,
    } as V3PoolInfo);
  }
  return pools;
}

/**
 * If tickLower or tickUpper have never been initialized for the given pool,
 * the contract will return 0n for feeGrowthOutside0X128 and feeGrowthOutside1X128.
 *
 * If we use these zero values when calculating a position's uncollected fees,
 * the result will be greatly overestimated — since the math would assume
 * that all fee growth happened inside the user's range.
 *
 * To avoid this, if we detect that either feeGrowthOutside values are 0n,
 * we call this function to scan either up or down through the tick bitmap
 * to find the nearest initialized tick.
 *
 * We then fetch feeGrowthOutside values from that initialized tick instead,
 * and use them in the fee calculation to ensure accuracy.
 * @param client       The EVM client to use for contract calls
 * @param tick         The original tick (tickLower or tickUpper) to check
 * @param direction    Direction to scan ('down' for tickLower, 'up' for tickUpper)
 * @param tickSpacing  Tick spacing of the pool
 * @param userPosition The user's position (used to bound scan range)
 * @param poolAddress  The pool address (used for error/debug context)
 * @returns The nearest initialized tick to use for fee growth calculation
 * @throws If no initialized tick is found within the scan range
 */
const getNearestInitializedTick = async (
  client: EvmClient,
  tick: number,
  direction: 'down' | 'up',
  tickSpacing: number,
  userPosition: Position,
  poolAddress: Address
): Promise<number> => {
  const normalizedTick = Math.floor(tick / tickSpacing);
  const initialWordPos = Math.floor(normalizedTick / BITMAP_WORD_SIZE);
  const bitIndex = normalizedTick % BITMAP_WORD_SIZE;

  const range = userPosition.tickUpper - userPosition.tickLower;
  const denominator = tickSpacing * BITMAP_WORD_SIZE;

  if (denominator <= 0 || range < 0) {
    throw new Error(
      `Invalid tick spacing or range for pool ${poolAddress} (tickLower=${userPosition.tickLower}, tickUpper=${userPosition.tickUpper}, tickSpacing=${tickSpacing})`
    );
  }

  const maxWordScan = Math.max(
    1,
    Number((range + denominator - 1) / denominator)
  );

  const wordPositions: number[] = [];
  for (let offset = 0; offset <= maxWordScan; offset++) {
    const wordPos =
      direction === 'down' ? initialWordPos - offset : initialWordPos + offset;
    wordPositions.push(wordPos);
  }

  const bitmapResults = await client.multicall({
    contracts: wordPositions.map((wordPos) => ({
      address: poolAddress,
      abi: v3PoolAbi,
      functionName: 'tickBitmap',
      args: [wordPos],
    })),
  });

  for (let i = 0; i < bitmapResults.length; i++) {
    const result = bitmapResults[i];
    const wordPos = wordPositions[i];

    if (!isSuccessful(result) || result.result === zeroBigInt) continue;

    const word = BigInt(result.result as bigint);
    const searchRange = [...Array(BITMAP_WORD_SIZE).keys()];
    const searchIndices =
      direction === 'down'
        ? searchRange.slice(0, bitIndex).reverse()
        : searchRange.slice(bitIndex + 1);

    for (const bit of searchIndices) {
      // eslint-disable-next-line no-bitwise
      if ((word >> BigInt(bit)) & 1n) {
        // Code rabbit protec me
        const foundTick = (wordPos * BITMAP_WORD_SIZE + bit) * tickSpacing;
        return foundTick;
      }
    }
  }
  throw new Error(
    `No initialized tick found within the scan range for pool ${poolAddress}`
  );
};

/**
 * @notice Resolves fallback tick data for uninitialized tickLower and/or tickUpper positions.
 *
 * @param client              EVM client for contract calls
 * @param poolAddress         Address of the Uniswap V3-style pool
 * @param tickSpacing         Tick spacing for the pool (used for normalization)
 * @param userPosition        The user's position (includes tickLower and tickUpper)
 * @param needsLowerFallback Whether tickLower needs to fallback to the nearest initialized tick
 * @param needsUpperFallback Whether tickUpper needs to fallback to the nearest initialized tick
 *
 * @return An object containing corrected `tickLowerData` and/or `tickUpperData`,
 *         with accurate feeGrowthOutside values for each.
 *
 * @throws If no initialized tick is found within the scan range in either direction
 */
async function handleFallbackTicks({
  client,
  poolAddress,
  tickSpacing,
  userPosition,
  needsLowerFallback,
  needsUpperFallback,
}: {
  client: EvmClient;
  poolAddress: Address;
  tickSpacing: number;
  userPosition: Position;
  needsLowerFallback: boolean;
  needsUpperFallback: boolean;
}): Promise<{
  tickLowerData?: TickStruct;
  tickUpperData?: TickStruct;
}> {
  // The logic here is a bit complex but its trade off needed to make all the calls in parallel.
  const fallbackCalls = [];
  const tickPromises: Promise<number | undefined>[] = [];

  if (needsLowerFallback) {
    tickPromises.push(
      getNearestInitializedTick(
        client,
        userPosition.tickLower,
        'down',
        tickSpacing,
        userPosition,
        poolAddress
      )
    );
  }

  if (needsUpperFallback) {
    tickPromises.push(
      getNearestInitializedTick(
        client,
        userPosition.tickUpper,
        'up',
        tickSpacing,
        userPosition,
        poolAddress
      )
    );
  }

  const tickResolutions = await Promise.all(tickPromises);

  let fallbackLower: number | undefined;
  let fallbackUpper: number | undefined;
  let i = 0;

  if (needsLowerFallback) {
    fallbackLower = tickResolutions[i];
    i += 1;
  }
  if (needsUpperFallback) {
    fallbackUpper = tickResolutions[i];
  }

  if (needsLowerFallback) {
    fallbackCalls.push({
      address: poolAddress,
      abi: v3PoolAbi,
      functionName: 'ticks',
      args: [fallbackLower],
    } as const);
  }

  if (needsUpperFallback) {
    fallbackCalls.push({
      address: poolAddress,
      abi: v3PoolAbi,
      functionName: 'ticks',
      args: [fallbackUpper],
    } as const);
  }

  const fallbackResults = (await client.multicall({
    contracts: fallbackCalls,
    allowFailure: false,
  })) as TickStruct[];

  const result: { tickLowerData?: TickStruct; tickUpperData?: TickStruct } = {};
  let j = 0;

  if (needsLowerFallback) {
    result.tickLowerData = fallbackResults[j];
    j += 1;
  }
  if (needsUpperFallback) {
    result.tickUpperData = fallbackResults[j];
  }

  return result;
}

export async function getPositionsData(
  poolAndPositions: PoolAndPosition[],
  client: EvmClient
): Promise<PositionData[]> {
  if (poolAndPositions.length === 0) return [];

  const positionPromises = poolAndPositions.map(async (pos) => {
    const { poolAddress, userPosition } = pos;

    try {
      const [
        slot0,
        feeGrowth0,
        feeGrowth1,
        tickSpacing,
        tickLowerInitial,
        tickUpperInitial,
      ] = await client.multicall({
        contracts: [
          { address: poolAddress, abi: v3PoolAbi, functionName: 'slot0' },
          {
            address: poolAddress,
            abi: v3PoolAbi,
            functionName: 'feeGrowthGlobal0X128',
          },
          {
            address: poolAddress,
            abi: v3PoolAbi,
            functionName: 'feeGrowthGlobal1X128',
          },
          {
            address: poolAddress,
            abi: v3PoolAbi,
            functionName: 'tickSpacing',
          },
          {
            address: poolAddress,
            abi: v3PoolAbi,
            functionName: 'ticks',
            args: [userPosition.tickLower],
          },
          {
            address: poolAddress,
            abi: v3PoolAbi,
            functionName: 'ticks',
            args: [userPosition.tickUpper],
          },
        ],
        allowFailure: false,
      });

      const [, , feeGrowthLower0, feeGrowthLower1] = tickLowerInitial;
      const [, , feeGrowthUpper0, feeGrowthUpper1] = tickUpperInitial;

      let tickLowerData = tickLowerInitial;
      let tickUpperData = tickUpperInitial;

      const needsLowerFallback =
        feeGrowthLower0 === zeroBigInt && feeGrowthLower1 === zeroBigInt;
      const needsUpperFallback =
        feeGrowthUpper0 === zeroBigInt && feeGrowthUpper1 === zeroBigInt;

      if (needsLowerFallback || needsUpperFallback) {
        const result = await handleFallbackTicks({
          client,
          poolAddress,
          tickSpacing,
          userPosition,
          needsLowerFallback,
          needsUpperFallback,
        });

        if (result.tickLowerData) tickLowerData = result.tickLowerData;
        if (result.tickUpperData) tickUpperData = result.tickUpperData;
      }

      // Below you will notice that we don't use all of the array indices this is not an issue we don't need them all
      const positionData: PositionData = {
        poolAddress,
        poolInfo: {
          id: poolAddress,
          slot0: {
            sqrtPriceX96: slot0[0].toString(),
            tick: Number(slot0[1]),
            observationIndex: Number(slot0[2]),
            observationCardinality: Number(slot0[3]),
            observationCardinalityNext: Number(slot0[4]),
            unlocked: slot0[5],
          },
          fees: {
            zeroX: feeGrowth0,
            oneX: feeGrowth1,
          },
        },
        userPosition,
        ticks: {
          lower: {
            liquidityGross: tickLowerData[0],
            liquidityNet: tickLowerData[1],
            feeGrowthOutside0X128: tickLowerData[3],
            feeGrowthOutside1X128: tickLowerData[4],
            tickCumulativeOutside: tickLowerData[6],
            secondsPerLiquidityOutsideX128: tickLowerData[7],
            secondsOutside: Number(tickLowerData[8]),
            initialized: tickLowerData[9],
          },
          upper: {
            liquidityGross: tickUpperData[0],
            liquidityNet: tickUpperData[1],
            feeGrowthOutside0X128: tickUpperData[3],
            feeGrowthOutside1X128: tickUpperData[4],
            tickCumulativeOutside: tickUpperData[6],
            secondsPerLiquidityOutsideX128: tickUpperData[7],
            secondsOutside: Number(tickUpperData[8]),
            initialized: tickUpperData[9],
          },
        },
      };

      return positionData;
    } catch (err) {
      console.warn(`Failed to fetch position data for ${poolAddress}`, err);
      return null;
    }
  });

  const settled = await Promise.all(positionPromises);
  return settled.filter((p): p is PositionData => p !== null);
}
