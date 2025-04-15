import { Job } from '../../Job';
import { Fetcher } from '../../Fetcher';
import getVaultsJob from './getVaultsJob';

export const jobs: Job[] = [getVaultsJob()];

export const fetchers: Fetcher[] = [];
