import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import { airdropFetcher, fetcher } from './airdropFetcher';

export const jobs: Job[] = [];
export const fetchers: Fetcher[] = [];
export { airdropFetcher };
export const airdropFetchersAsFetchers: Fetcher[] = [fetcher];
