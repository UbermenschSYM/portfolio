import { Address, getAddress } from 'viem';
import { Job, JobExecutor } from '../../Job';

import { Cache } from '../../Cache';
import {
  PLATFORM_ID,
  STAKEWISE_LEVERAGE_POSITIONS_CACHE_PREFIX,
  StakewiseSupportedNetworkIds,
} from './constants';
import { getStakewiseLeverageStrategyPositions } from './subgraph';
import {
  LeveragePositionsByOwnerRecord,
  LeverageStrategyPosition,
} from './types';

export function getLeveragePositionsJob(
  networkId: StakewiseSupportedNetworkIds
): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const leveragePositions = await getStakewiseLeverageStrategyPositions();

    if (!leveragePositions.length) return;

    const leveragePositionsByOwner = leveragePositions
      .filter((p) => p.osTokenShares !== '0')
      .reduce<LeveragePositionsByOwnerRecord>((acc, position) => {
        const userAddress: Address = getAddress(position.user);
        const normalizedPosition: LeverageStrategyPosition = {
          ...position,
          user: userAddress,
        };

        if (!acc[userAddress]) acc[userAddress] = [];
        acc[userAddress].push(normalizedPosition);

        return acc;
      }, {});

    await cache.setItem(
      STAKEWISE_LEVERAGE_POSITIONS_CACHE_PREFIX,
      leveragePositionsByOwner,
      {
        prefix: STAKEWISE_LEVERAGE_POSITIONS_CACHE_PREFIX,
        networkId,
      }
    );
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-leverage-positions`,
    executor,
    labels: ['normal'],
  };
}
