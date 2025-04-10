import { PortfolioElement } from '@sonarwatch/portfolio-core';

import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { networkId, platformId } from '../rocketpool/constants';
import { getStakingPositions } from '../rocketpool/fetchers/staking';

const executor: FetcherExecutor = async (
  owner: string,
  cache: Cache
): Promise<PortfolioElement[]> => {
  const stakingPositions = await getStakingPositions(
    getAddress(owner),
    cache,
    networkId
  );
  return stakingPositions;
};

const fetcher: Fetcher = {
  id: `${platformId}-${networkId}-positions`,
  networkId,
  executor,
};

export default fetcher;
