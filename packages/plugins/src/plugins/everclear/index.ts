import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import positionFetcher from './positionFetcher';
import tokenJob from './tokenJob';

export const jobs: Job[] = [tokenJob];
export const fetchers: Fetcher[] = [positionFetcher];
