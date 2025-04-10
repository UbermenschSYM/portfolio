import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { renzoNetworkConfigs } from './constants';
import { getPositionsFetcher } from './getPositionsFetcher';
import { getRatesJob } from './getRatesJob';

export const jobs: Job[] = [
  ...renzoNetworkConfigs.flatMap((config) => getRatesJob(config)),
];
export const fetchers: Fetcher[] = [
  ...renzoNetworkConfigs.flatMap((config) => getPositionsFetcher(config)),
];
