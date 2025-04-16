import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import getMarketsJob from './getMarketsJob';
import { getPositionsFetcher } from './positionFetcher';
import vePendleFetcher from './vePendleFetcher';
import merkleDistributionJob from './merkleDistributionJob';

export const jobs: Job[] = [
  merkleDistributionJob,
  getMarketsJob(NetworkId.ethereum),
];

export const fetchers: Fetcher[] = [
  vePendleFetcher,
  getPositionsFetcher(NetworkId.ethereum),
];
