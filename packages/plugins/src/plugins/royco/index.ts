import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { PLATFORM_ID } from './constant';
import getDepositFetcher from './depositFetcher';
import { NetworkId } from '@sonarwatch/portfolio-core';

export const jobs: Job[] = [];
export const fetchers: Fetcher[] = [
  // Positions on networks other than Plume are not supported
  getDepositFetcher(NetworkId.plume, PLATFORM_ID),
];
