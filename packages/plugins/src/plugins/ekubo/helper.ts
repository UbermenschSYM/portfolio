import BigNumber from 'bignumber.js';
import axios from 'axios';
import { formatAddress, NetworkId } from '@sonarwatch/portfolio-core';
import { EkuboPool, EkuboPosition, EkuboToken } from './types';
import { sqrtPriceX128ToPrice } from '../../utils/clmm/tokenPricesFromSqrt';
import { BASE_EKUBO_API_URL, platformId } from './constants';

export async function fetchPoolsAndTokens() {
  const { data } = await axios.get<EkuboPool[]>(`${BASE_EKUBO_API_URL}/pools`);
  const { data: tokens } = await axios.get<EkuboToken[]>(
    `${BASE_EKUBO_API_URL}/tokens`
  );

  if (!data?.length) throw new Error('No ekubo pools found');

  const poolsWithFormatting: EkuboPool[] = data.map((pool) => ({
    ...pool,
    token0: formatAddress(pool.token0, NetworkId.starknet),
    token1: formatAddress(pool.token1, NetworkId.starknet),
    sqrt_ratio: BigInt(pool.sqrt_ratio).toString(), // hex number to string
  }));

  const tokensWithFormatting: EkuboToken[] = tokens.map((token) => ({
    ...token,
    l2_token_address: formatAddress(token.l2_token_address, NetworkId.starknet),
  }));

  return {
    pools: poolsWithFormatting,
    tokens: tokensWithFormatting,
  };
}

export async function fetchPositionsByOwner(
  owner: string
): Promise<EkuboPosition[]> {
  // Using api call in a fetcher is not recommended, but it's the only way to get the data
  // for now unless we run an indexer, which is not a priority for now
  const { data } = await axios.get<{ data: EkuboPosition[] }>(
    `${BASE_EKUBO_API_URL}/positions/${owner}`,
    {
      params: {
        showClosed: false,
      },
    }
  );

  const positions = data?.data;

  if (!positions?.length) return [];

  const formattedPositions: EkuboPosition[] = positions.map((position) => ({
    ...position,
    pool_key: {
      ...position.pool_key,
      token1: formatAddress(position.pool_key.token1, NetworkId.starknet),
      token0: formatAddress(position.pool_key.token0, NetworkId.starknet),
    },
  }));

  return formattedPositions;
}

const TWO_POW_128 = new BigNumber(2).pow(128);
// Helper function to calculate TVL and pool price data
export function calculatePoolData(
  pool: EkuboPool,
  decimals0: number,
  decimals1: number
) {
  // sqrtPrice and Liquidity
  const sqrt = new BigNumber(pool.sqrt_ratio).div(TWO_POW_128);
  const liquidity = new BigNumber(pool.liquidity);

  // approx amounts in liq
  const amount0 = liquidity // token0 units
    .div(sqrt)
    .div(new BigNumber(10).pow(decimals0));
  const amount1 = liquidity // token1 units
    .times(sqrt)
    .div(new BigNumber(10).pow(decimals1));

  // https://docs.ekubo.org/integration-guides/reference/reading-pool-price
  // pool price: token1 per token0
  const token1PerToken0 = sqrtPriceX128ToPrice(
    BigNumber(pool.sqrt_ratio),
    decimals0,
    decimals1
  );

  return {
    amount0,
    amount1,
    token1PerToken0,
  };
}

// convert Ekubo tick (1.000001^tick) to v3 tick (1.0001^tick)
const V3_TICKS_PER_EKUBO_TICK = Math.log(1.000001) / Math.log(1.0001); // ln(1.000001)/ln(1.0001)
export const toV3Tick = (ekuboTick: BigNumber.Value): number =>
  new BigNumber(ekuboTick)
    .times(V3_TICKS_PER_EKUBO_TICK)
    .integerValue(BigNumber.ROUND_HALF_UP)
    .toNumber();
