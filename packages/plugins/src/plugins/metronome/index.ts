import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';
import getMetronomeFetcher from './metronomeFetcher';
import getMetronomeJob from './metronomeJob';
import { METRONOME_NETWORK_ID } from './constants';
import getMetronomeStakedFetcher from './metronomeStakedFetcher';

// To test locally run the Curve Token Prices Job on Ethereum
export const jobs: Job[] = [getMetronomeJob(METRONOME_NETWORK_ID)];
export const fetchers: Fetcher[] = [
  getMetronomeFetcher(METRONOME_NETWORK_ID),
  getMetronomeStakedFetcher(METRONOME_NETWORK_ID),
];
