import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';

import { NetworkId } from '@sonarwatch/portfolio-core';
import getPortfolioPositionJob from './portfolioPositionJob';
import { PLATFORM_ID } from './constant';
import getPortfolioPositionsFetcher from './portfolioPositionFetcher';

export const jobs: Job[] = [getPortfolioPositionJob(NetworkId.ethereum)];

export const fetchers: Fetcher[] = [
  getPortfolioPositionsFetcher(NetworkId.ethereum, PLATFORM_ID),
];
