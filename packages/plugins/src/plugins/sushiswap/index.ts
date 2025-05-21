import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import getPositionsV2Fetcher from '../uniswap-v2/getPositionsV2Fetcher';
import {
  ethereumTheGraphV2,
  PLATFORM_ID,
  ETHEREUM_CHAIN_ID,
} from './constants';
import getPoolsJob from '../uniswap-v2/getPoolsJob';
import { getUniV3PositionsFetcher } from '../uniswap/getUniV3PositionsFetcher';
import { getFarmingJob } from './farmingJob';
import { getFarmingFetcher } from './farmingFetcher';
import getStakedFetcher from './stakedFetcher';
import { getDepositJob } from './depositJob';
import getDepositFetcher from './depositFetcher';
import aptosPoolsJob from './aptos/poolsJob';
import { getPoolTokenPricesJob } from './poolTokenPricesJob';
import { getPoolsAbi } from '../uniswap/abis';
import { getPositionsData } from '../uniswap/helpers';

export const jobs: Job[] = [
  getPoolsJob(NetworkId.ethereum, PLATFORM_ID, ethereumTheGraphV2, 'v2'),
  getFarmingJob(NetworkId.ethereum, ETHEREUM_CHAIN_ID),
  getDepositJob(NetworkId.ethereum),
  getPoolTokenPricesJob(NetworkId.ethereum, ETHEREUM_CHAIN_ID),

  aptosPoolsJob,
  // getPoolsJob(NetworkId.polygon, platformId, 'v2', polygonTheGraphV2),
  // getPoolsJob(NetworkId.avalanche, platformId, 'v2', avalancheTheGraphV2),
  // getPoolsJob(NetworkId.bnb, platformId, 'v2', bnbTheGraphV2),
];
export const fetchers: Fetcher[] = [
  getPositionsV2Fetcher(NetworkId.ethereum, PLATFORM_ID), // To test locally run both price and pool jobs
  getFarmingFetcher(NetworkId.ethereum), // To test locally run both farm and pool jobs
  getStakedFetcher(NetworkId.ethereum),
  getDepositFetcher(NetworkId.ethereum),

  getUniV3PositionsFetcher(
    {
      networkId: NetworkId.ethereum,
      factory: '0xbACEB8eC6b9355Dfc0269C18bac9d6E2Bdc29C4F',
      positionManager: '0x2214A42d8e2A1d20635c2cb0664422c528B6A432',
      getPoolsAbi,
      getPositionsData,
    },
    PLATFORM_ID,
    'v3'
  ),
  // getPositionsV2Fetcher(NetworkId.polygon, PLATFORM_ID, 'v2'),
  // getPositionsV2Fetcher(NetworkId.avalanche, PLATFORM_ID, 'v2'),
  // getPositionsV2Fetcher(NetworkId.bnb, PLATFORM_ID, 'v2'),
];
