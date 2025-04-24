import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { yieldFetcher } from './yieldFetcher';
import { farmingFetcher } from './farmingFetcher';
import { stakedFetcher } from './stakedFetcher';
import { lpFetcher } from './liquidityPoolFetcher';
import { leveragedFarmingFetcher } from './leveragedFarmingFetcher';
import { poolsJob } from './poolsJob';
import { rewardsFetcher } from './rewardsFetcher';
import { rewardsJob } from './rewardsJob';
import { creditManagersJob } from './creditManagersJob';
import { farmingJob } from './farmingJob';

export const jobs: Job[] = [
  poolsJob(NetworkId.ethereum),
  farmingJob(NetworkId.ethereum),
  creditManagersJob(NetworkId.ethereum),
  rewardsJob,
];
export const fetchers: Fetcher[] = [
  yieldFetcher(NetworkId.ethereum),
  farmingFetcher(NetworkId.ethereum),
  stakedFetcher(NetworkId.ethereum),
  lpFetcher(NetworkId.ethereum),
  leveragedFarmingFetcher(NetworkId.ethereum),
  rewardsFetcher,
];
