import { NetworkId } from '@sonarwatch/portfolio-core';
import { Job } from '../../Job';
import { Fetcher } from '../../Fetcher';
import siloFetcher from './siloFetcher';
import siloRewardFetcher from './siloRewardFetcher';
import { getSiloJob } from './siloJob';

export const jobs: Job[] = [getSiloJob(NetworkId.ethereum)];

export const fetchers: Fetcher[] = [
  siloFetcher(NetworkId.ethereum),
  siloRewardFetcher(NetworkId.ethereum),
];
