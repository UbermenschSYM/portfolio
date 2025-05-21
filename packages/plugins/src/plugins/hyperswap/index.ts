import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import getPoolsJob from '../uniswap-v2/getPoolsJob';
import { FACTORY_ADDRESS_V2, platformId } from './constants';
import getPositionsV2Fetcher from '../uniswap-v2/getPositionsV2Fetcher';

export const jobs: Job[] = [
  getPoolsJob(NetworkId.hyperevm, platformId, FACTORY_ADDRESS_V2),
];
export const fetchers: Fetcher[] = [
  getPositionsV2Fetcher(NetworkId.hyperevm, platformId),
];
