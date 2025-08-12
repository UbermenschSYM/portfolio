import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import poolsJob from './poolsJob';
import positionFetcher from './positionFetcher';

export const jobs: Job[] = [poolsJob];
export const fetchers: Fetcher[] = [positionFetcher];
