import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { CrvNetworkId } from './constants';
import poolsJob from './poolsJob';
import gaugesJob from './gaugesJob';
import { getPositionsFetcher } from './getPositionsFetcher';
import { getPoolTokenPricesJob } from './poolTokenPricesJob';
// import votingEscrowFetcher from './votingEscrowFetcher';
// import vestingEscrowFetcher from './vestingEscrowFetcher';

export const jobs: Job[] = [
  poolsJob,
  gaugesJob,
  getPoolTokenPricesJob(CrvNetworkId.fraxtal),
  getPoolTokenPricesJob(CrvNetworkId.ethereum),
];

export const fetchers: Fetcher[] = [
  // getPositionsFetcher(CrvNetworkId.ethereum),
  // getPositionsFetcher(CrvNetworkId.polygon),
  // getPositionsFetcher(CrvNetworkId.avalanche),
  getPositionsFetcher(CrvNetworkId.fraxtal),
  // votingEscrowFetcher,
  // vestingEscrowFetcher,
];
