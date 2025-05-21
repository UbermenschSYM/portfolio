import { NetworkId } from '@sonarwatch/portfolio-core';
import { gql } from 'graphql-request';
import { UniswapNetworkConfig } from './types';
import { getPoolsAbi } from './abis';
import { getPositionsData } from './helpers';

export const platformId = 'uniswap3';

export const BASE_SUBGRAPH_URL = `https://gateway.thegraph.com/api/${process.env['SUBGRAPH_API_KEY']}/subgraphs/id`;
export const MIN_POOL_TVL = 5_000;

export const uniswapNetworksConfigs: UniswapNetworkConfig[] = [
  {
    networkId: NetworkId.ethereum,
    factory: '0x1f98431c8ad98523631ae4a59f267346ea31f984',
    positionManager: '0xc36442b4a4522e871399cd717abdd847ab11fe88',
    getPoolsAbi,
    getPositionsData,
    subgraphUrl: `${BASE_SUBGRAPH_URL}/5zvR82QoaXYFyDEKLZ9t6v9adgnptxYpKpSbxtgVENFV`,
  },
  // {
  //   networkId: NetworkId.polygon,
  //   factory: '0x1f98431c8ad98523631ae4a59f267346ea31f984',
  //   positionManager: '0xc36442b4a4522e871399cd717abdd847ab11fe88',
  // },
  // {
  //   networkId: NetworkId.arbitrum,
  //   factory: '0x1f98431c8ad98523631ae4a59f267346ea31f984',
  //   positionManager: '0xc36442b4a4522e871399cd717abdd847ab11fe88',
  // },
  // {
  //   networkId: NetworkId.base,
  //   factory: '0x33128a8fC17869897dcE68Ed026d694621f6FDfD',
  //   positionManager: '0x03a520b32C04BF3bEEf7BEb72E919cf822Ed34f1',
  // },
  // {
  //   networkId: NetworkId.bnb,
  //   factory: '0xdB1d10011AD0Ff90774D0C6Bb92e5C5c8b4461F7',
  //   positionManager: '0x7b8A01B39D58278b5DE7e48c8449c9f4F5170613',
  // },
  // {
  //   networkId: NetworkId.optimism,
  //   factory: '0x1f98431c8ad98523631ae4a59f267346ea31f984',
  //   positionManager: '0xc36442b4a4522e871399cd717abdd847ab11fe88',
  // },
];

export const POOLS_QUERY = gql`
  query fetchPools($first: Int!, $skip: Int!, $minTvl: Int!) {
    pools(
      first: $first
      skip: $skip
      where: { totalValueLockedUSD_gt: $minTvl, liquidity_gt: "0" }
      orderBy: totalValueLockedUSD
      orderDirection: desc
    ) {
      id
      token0Price
      token1Price
      totalValueLockedToken0
      totalValueLockedToken1
      token0 {
        id
        decimals
      }
      token1 {
        id
        decimals
      }
      totalValueLockedUSD
    }
  }
`;
