import { NetworkId, PortfolioElement } from '@sonarwatch/portfolio-core';

import { getAddress } from 'viem';
import { Cache } from '../../../Cache';
import { Fetcher, FetcherExecutor } from '../../../Fetcher';
import { networkId, PLATFORM_ID } from '../constants';

import { getLiquidityPositions } from './liquidity';
import { getFarmingPositions } from './farming';

const executor: FetcherExecutor = async (
  owner: string,
  cache: Cache
): Promise<PortfolioElement[]> => {
  const [liquidityPositions, farmingPositions] = await Promise.all([
    getLiquidityPositions(getAddress(owner), cache, networkId),
    getFarmingPositions(getAddress(owner), cache, networkId),
  ]);

  return [...liquidityPositions, ...farmingPositions];
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-${networkId}-positions`,
  networkId: NetworkId.ethereum,
  executor,
};

export default fetcher;
