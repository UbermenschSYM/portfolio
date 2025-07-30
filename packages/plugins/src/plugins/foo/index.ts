import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import marketsJob from './marketsJob';
import {
  airdropFetcher as s1AirdropFetcher,
  fetcher as s1Fetcher,
} from './airdropFetcher';
import positionsSolanaFetcher from './positionsSolanaFetcher';

export const jobs: Job[] = [marketsJob];
export const fetchers: Fetcher[] = [positionsSolanaFetcher];
export { s1AirdropFetcher };
export const airdropFetchersAsFetchers: Fetcher[] = [s1Fetcher];
