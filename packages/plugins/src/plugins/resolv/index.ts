import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';

import { network, PLATFORM_ID, stakedResolvAddresses } from './constant';
import getStakedResolvFetcher from './stakedResolvFetcher';
import getStakedResolvJob from './stakedResolvJob';

export const jobs: Job[] = [getStakedResolvJob(network, stakedResolvAddresses)];

export const fetchers: Fetcher[] = [
  getStakedResolvFetcher(network, PLATFORM_ID),
];
