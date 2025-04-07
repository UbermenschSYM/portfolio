import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import poolsJob from './jobs/liquidityJob';
import positionsFetcher from './fetchers/positionsFetcher';

export const jobs: Job[] = [poolsJob];
export const fetchers: Fetcher[] = [positionsFetcher];
