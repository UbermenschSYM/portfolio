import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { network, PLATFORM_ID } from './constant';

import getVaultPositionJob from './vaultPositionJob';
import getVaultPositionFetcher from './vaultPositionFetcher';

export const jobs: Job[] = [getVaultPositionJob(network)];

export const fetchers: Fetcher[] = [
  getVaultPositionFetcher(network, PLATFORM_ID),
];
