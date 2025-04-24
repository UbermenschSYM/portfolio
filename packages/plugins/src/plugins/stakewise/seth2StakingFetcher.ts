import { getAddress } from 'viem';
import { ethereumNativeAddress } from '@sonarwatch/portfolio-core';
import { Fetcher, FetcherExecutor } from '../../Fetcher';

import { Cache } from '../../Cache';
import {
  PLATFORM_ID,
  SETH2_STAKING_CONTRACT_ADDRESS,
  StakewiseSupportedNetworkIds,
} from './constants';

import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { getBalances } from '../../utils/evm/getBalances';
import { zeroBigInt } from '../../utils/misc/constants';

export function getSETH2StakedFetcher(
  networkId: StakewiseSupportedNetworkIds
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);

    const [balance] = await getBalances(
      ownerAddress,
      [SETH2_STAKING_CONTRACT_ADDRESS],
      networkId
    );

    if (!balance || balance === zeroBigInt) return [];

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    elementRegistry
      .addElementMultiple({
        label: 'Staked',
        name: 'StakeWise Staked ETH2',
      })
      .addAsset({
        address: ethereumNativeAddress,
        amount: balance.toString(),
      });

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-seth2-staked`,
    networkId,
    executor,
  };
}
