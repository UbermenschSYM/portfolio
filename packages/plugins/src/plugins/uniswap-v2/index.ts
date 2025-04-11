import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';

import { platformId, theGraphUrl, version } from './constants';
import getPoolsJob from './getPoolsJob';

import getPositionsV2Fetcher from './getPositionsV2Fetcher';

export const jobs: Job[] = [
  getPoolsJob(NetworkId.ethereum, platformId, theGraphUrl, version),
];
export const fetchers: Fetcher[] = [
  getPositionsV2Fetcher(NetworkId.ethereum, platformId, version),
];
