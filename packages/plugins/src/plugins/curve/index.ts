import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { CrvNetworkId } from './constants';
import poolsJob from './poolsJob';
import gaugesJob from './gaugesJob';
import { getPositionsFetcher } from './getPositionsFetcher';
import votingEscrowFetcher from './votingEscrowFetcher';
import rewardsFetcher from './rewardsFetcher';
import yieldFetcher from './yieldFetcher';
import vestingFetcher from './vestingFetcher';
import depositFetcher from './depositFetcher';
import { getPoolTokenPricesJob } from './poolTokenPricesJob';
import yieldConversionJob from './yieldJob';

export const jobs: Job[] = [
  poolsJob,
  gaugesJob,
  yieldConversionJob,
  getPoolTokenPricesJob(CrvNetworkId.ethereum),
  getPoolTokenPricesJob(CrvNetworkId.fraxtal),
];

export const fetchers: Fetcher[] = [
  getPositionsFetcher(CrvNetworkId.ethereum),
  getPositionsFetcher(CrvNetworkId.fraxtal),
  votingEscrowFetcher,
  rewardsFetcher,
  yieldFetcher,
  vestingFetcher,
  depositFetcher,
];
