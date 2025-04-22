import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { getPositionsFetcher } from './getPositionFetcher';
import getPricingJob from './pricingJob';
import getSubscriptionJob from './subscriptionJob';

export const jobs: Job[] = [
  getPricingJob(NetworkId.ethereum),
  getSubscriptionJob(NetworkId.ethereum),
];

export const fetchers: Fetcher[] = [getPositionsFetcher(NetworkId.ethereum)];
