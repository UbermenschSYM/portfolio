import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import getPoolsJob from '../uniswap-v2/getPoolsJob';
import { FACTORY_ADDRESS_V2, PLATFORM_ID, V3_CONFIG } from './constants';
import { getV2PositionsFetcher } from './getV2PositionsFetcher';
import getV3PoolPrices from './getV3PoolPrices';
import { getUniV3PositionsFetcher } from '../uniswap/getUniV3PositionsFetcher';

/* 
  1. This is a Velodrome fork, I'm not sure how close this code is to velodrome.
     so if I ever finish doing velodrome I might just move all this code into the
     velodrome folder if it is the same (I think it will be)

  2. On purrsec they have verified some of their contracts with the uniswap abi
     which is not compatible. If you run into issues usually the velodrome abi will
     work, if not you will have to reach of to the team on discord because as of 
     May 2025 they don't have anything open source

    0x2306ce07DdcA3829CDb1a2A14653DBEfc211A9F1 v2tester
    0x9ab020fd91d6909e3d0cbf6c078f8b8163836c06 v3tester
*/

export const jobs: Job[] = [
  getPoolsJob(NetworkId.hyperevm, PLATFORM_ID, FACTORY_ADDRESS_V2),
  getV3PoolPrices(PLATFORM_ID, V3_CONFIG),
];
export const fetchers: Fetcher[] = [
  getV2PositionsFetcher(NetworkId.hyperevm),
  getUniV3PositionsFetcher(V3_CONFIG, PLATFORM_ID, 'V3'),
];
