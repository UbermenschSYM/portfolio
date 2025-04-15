import { NetworkId } from '@sonarwatch/portfolio-core';
import { Job } from '../../Job';
import { Fetcher } from '../../Fetcher';
import sparkYieldJob from './sparkYieldJob';
import sparkYieldFetcher from './sparkYieldFetcher';
import { LENDING_CONFIGS, PLATFORM_ID } from './constants';
import lendingPoolsJob from '../aave/lendingPoolsJob';
import getLendingFetcher from '../aave/getLendingFetcher';

export const jobs: Job[] = [
  lendingPoolsJob(PLATFORM_ID, LENDING_CONFIGS),
  sparkYieldJob(NetworkId.ethereum),
];

export const fetchers: Fetcher[] = [
  sparkYieldFetcher(NetworkId.ethereum),
  getLendingFetcher(NetworkId.ethereum, PLATFORM_ID, 2, LENDING_CONFIGS),
];
