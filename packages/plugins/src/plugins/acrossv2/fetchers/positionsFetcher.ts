import { NetworkId, PortfolioElement } from '@sonarwatch/portfolio-core';

import { getAddress } from 'viem';
import { Cache } from '../../../Cache';
import { Fetcher, FetcherExecutor } from '../../../Fetcher';
import { platformId } from '../constants';

import { getLiquidityPositions } from './liquidity';
import { getFarmingPositions } from './farming';

const executor: FetcherExecutor = async (
  owner: string,
  cache: Cache
): Promise<PortfolioElement[]> => {
  const [liquidityPositions, farmingPositions] = await Promise.all([
    getLiquidityPositions(getAddress(owner), cache),
    getFarmingPositions(getAddress(owner), cache),
  ]);

  return [...liquidityPositions, ...farmingPositions];
};

const fetcher: Fetcher = {
  id: `${platformId}-positions`,
  networkId: NetworkId.ethereum,
  executor,
};

export default fetcher;
