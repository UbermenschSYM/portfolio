import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { PLATFORM_ID } from './constant';

import getVaultPositionJob from './vaultPositionJob';
import getVaultPositionFetcher from './vaultPositionFetcher';
import { NetworkId } from '@sonarwatch/portfolio-core';

export const jobs: Job[] = [
  getVaultPositionJob(NetworkId.arbitrum),
  getVaultPositionJob(NetworkId.avalanche),
  getVaultPositionJob(NetworkId.base),
  getVaultPositionJob(NetworkId.ethereum),
];

export const fetchers: Fetcher[] = [
  getVaultPositionFetcher(NetworkId.arbitrum, PLATFORM_ID),
  getVaultPositionFetcher(NetworkId.avalanche, PLATFORM_ID),
  getVaultPositionFetcher(NetworkId.base, PLATFORM_ID),
  getVaultPositionFetcher(NetworkId.ethereum, PLATFORM_ID),
];
