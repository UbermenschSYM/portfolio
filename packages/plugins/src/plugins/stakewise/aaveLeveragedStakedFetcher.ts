import { getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';

import { Cache } from '../../Cache';
import {
  OS_TOKEN_ADDRESS,
  PLATFORM_ID,
  STAKEWISE_LEVERAGE_POSITIONS_CACHE_PREFIX,
  StakewiseSupportedNetworkIds,
} from './constants';

import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { LeveragePositionsByOwnerRecord } from './types';

export function getAaveLeverageStakedFetcher(
  networkId: StakewiseSupportedNetworkIds
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);
    const leveragePositionsByOwner =
      await cache.getItem<LeveragePositionsByOwnerRecord>(
        STAKEWISE_LEVERAGE_POSITIONS_CACHE_PREFIX,
        {
          networkId,
          prefix: STAKEWISE_LEVERAGE_POSITIONS_CACHE_PREFIX,
        }
      );
    if (
      !leveragePositionsByOwner ||
      Object.keys(leveragePositionsByOwner).length === 0 ||
      leveragePositionsByOwner[ownerAddress] === undefined ||
      leveragePositionsByOwner[ownerAddress].length === 0
    ) {
      return [];
    }

    const positions = leveragePositionsByOwner[ownerAddress];

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    positions.forEach((position) => {
      elementRegistry
        .addElementMultiple({
          label: 'Staked',
          name: 'Boosted',
        })
        .addAsset({
          address: OS_TOKEN_ADDRESS,
          amount: position.osTokenShares,
        });
    });
    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-leverage-staked`,
    networkId,
    executor,
  };
}
