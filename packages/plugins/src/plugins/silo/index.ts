import { NetworkId } from '@sonarwatch/portfolio-core';
import { Job } from '../../Job';
import { Fetcher } from '../../Fetcher';
import { getSiloJobV2 } from './v2/siloJobV2';
import siloFetcher from './v2/siloFetcherV2';

export const jobs: Job[] = [
  // getSiloJob(NetworkId.ethereum),
  getSiloJobV2(NetworkId.avalanche),
];

export const fetchers: Fetcher[] = [
  siloFetcher(NetworkId.avalanche),
  // siloFetcher(NetworkId.ethereum),
  // siloRewardFetcher(NetworkId.ethereum),
];
