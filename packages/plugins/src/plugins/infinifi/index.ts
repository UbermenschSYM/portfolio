import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';

import getLockedPositionJob from './lockedPositionJob';
import { network, PLATFORM_ID, stakedPositionAddresses } from './constant';
import getLockedPositionFetcher from './lockedPositionFetcher';
import getStakedPositionFetcher from './stakedPositionFetcher';
import getStakedPositionJob from './stakedPositionJob';

export const jobs: Job[] = [
  getLockedPositionJob(network),
  getStakedPositionJob(network, stakedPositionAddresses),
];

export const fetchers: Fetcher[] = [
  getLockedPositionFetcher(network, PLATFORM_ID),
  getStakedPositionFetcher(network, PLATFORM_ID),
];