import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { ankrNetworkConfigs } from './constants';
import { getPositionsFetcher } from './getPositionsFetcher';

export const jobs: Job[] = [];
export const fetchers: Fetcher[] = [
  ...ankrNetworkConfigs.flatMap((config) => getPositionsFetcher(config)),
];