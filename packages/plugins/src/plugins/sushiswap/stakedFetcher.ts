import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getBalances } from '../../utils/evm/getBalances';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { PLATFORM_ID, X_SUSHI_TOKEN } from './constants';
import { zeroBigInt } from '../../utils/misc/constants';

/**
 * Simple fetcher to call the balances on 1 hardcoded contract for the staked Sushi token
 * @param networkId - The network ID
 * @returns The fetcher
 */
function getStakedFetcher(networkId: EvmNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

    const balance = await getBalances(owner, [X_SUSHI_TOKEN], networkId);

    if (!balance[0] || balance[0] === zeroBigInt) return [];

    const element = elementRegistry.addElementMultiple({
      label: 'Staked',
    });

    element.addAsset({
      address: X_SUSHI_TOKEN,
      amount: balance[0].toString(),
    });

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-staked`,
    networkId,
    executor,
  };
}

export default getStakedFetcher;
