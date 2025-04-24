import { getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';

import { Cache } from '../../Cache';
import {
  GEAR_STAKING_V3_ADDRESS,
  GEAR_TOKEN_ADDRESS,
  GearboxNetworkIdType,
  PLATFORM_ID,
} from './constants';

import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { getBalances } from '../../utils/evm/getBalances';
import { zeroBigInt } from '../../utils/misc/constants';

export function stakedFetcher(networkId: GearboxNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);

    const [balance] = await getBalances(
      ownerAddress,
      [GEAR_STAKING_V3_ADDRESS],
      networkId
    );

    if (!balance || balance === zeroBigInt) return [];

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    const element = elementRegistry.addElementMultiple({
      label: 'Staked',
    });

    element.addAsset({
      address: GEAR_TOKEN_ADDRESS,
      amount: balance.toString(),
    });
    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-staked`,
    networkId,
    executor,
  };
}
