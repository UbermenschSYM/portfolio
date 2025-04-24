import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { getVaultsJob } from './vaultsJobs';
import { getLendingFetcher } from './lendingFetcher';
import { getAaveLeverageStakedFetcher } from './aaveLeveragedStakedFetcher';
import { getLeveragePositionsJob } from './leveragedStrategiesJob';
import { getSETH2StakedFetcher } from './seth2StakingFetcher';
import { getRewardsFetcher } from './rewardsFetcher';

export const jobs: Job[] = [
  getVaultsJob(NetworkId.ethereum),
  getLeveragePositionsJob(NetworkId.ethereum),
];

export const fetchers: Fetcher[] = [
  getLendingFetcher(NetworkId.ethereum),
  getAaveLeverageStakedFetcher(NetworkId.ethereum),
  getSETH2StakedFetcher(NetworkId.ethereum),
  getRewardsFetcher(NetworkId.ethereum),
];
