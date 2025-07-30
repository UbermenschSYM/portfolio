import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import {
  airdropFetcher as s1AirdropFetcher,
  fetcher as s1Fetcher,
} from './s1AirdropFetcher';
import { AirdropFetcher } from '../../AirdropFetcher';
import {
  airdropFetcher as nclbAirdropFetcher,
  fetcher as nclbFetcher,
} from './nclbAirdropFetcher';
import stakingFetcher from './stakingFetcher';
import lstsJob from './lstsJob';
import { asrAirdropFetcher, asrFetcher } from './asrAirdropFetcher';

export const jobs: Job[] = [lstsJob];
export const fetchers: Fetcher[] = [stakingFetcher];
export const airdropFetchers: AirdropFetcher[] = [
  s1AirdropFetcher,
  nclbAirdropFetcher,
  asrAirdropFetcher,
];
export const airdropFetchersAsFetchers: Fetcher[] = [
  s1Fetcher,
  asrFetcher,
  nclbFetcher,
];
