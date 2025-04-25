import { Fetcher } from '../../Fetcher';
import { Job } from '../../Job';

import { platformId, uniswapNetworksConfigs } from './constants';
import { getUniV3PositionsFetcher } from './getUniV3PositionsFetcher';
import getUniV3PoolPrices from './getUniV3PoolPrices';

export const jobs: Job[] = [
  ...uniswapNetworksConfigs.map((config) =>
    getUniV3PoolPrices(config.networkId, platformId, config.subgraphUrl)
  ),
];

export const fetchers: Fetcher[] = [
  ...uniswapNetworksConfigs.map((config) =>
    getUniV3PositionsFetcher(config, platformId, 'V3')
  ),
];
