import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import offersFetcher from './offersFetcher';
import {
  airdropFetcher as fidaAirdropFetcher,
  fetcher as fidaAirdropFetcherAsFetcher,
} from './airdropFetcher';
import {
  airdropFetcher as snsAirdropFetcher,
  fetcher as snsFetcher,
} from './snsAirdropFetcher';

export const jobs: Job[] = [];
export const fetchers: Fetcher[] = [offersFetcher];

export const airdropFetchers = [snsAirdropFetcher, fidaAirdropFetcher];
export const airdropFetchersAsFetchers: Fetcher[] = [
  fidaAirdropFetcherAsFetcher,
  snsFetcher,
];
