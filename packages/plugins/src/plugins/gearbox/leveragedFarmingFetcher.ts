import { getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';

import { Cache } from '../../Cache';
import {
  GEARBOX_CREDIT_DATA_PREFIX,
  GearboxNetworkIdType,
  PLATFORM_ID,
} from './constants';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { CreditData } from './types';
import {
  getCreditAccountPositions,
  getOwnersCreditAccounts,
} from './helpers/leveragedFarming';

export function leveragedFarmingFetcher(
  networkId: GearboxNetworkIdType
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const creditData = await cache.getItem<CreditData>(
      GEARBOX_CREDIT_DATA_PREFIX,
      {
        networkId,
        prefix: GEARBOX_CREDIT_DATA_PREFIX,
      }
    );
    if (
      !creditData ||
      !Object.keys(creditData.creditAccountsToCreditManager).length ||
      !creditData.creditAccounts.length
    ) {
      return [];
    }

    const { creditAccounts, creditAccountsToCreditManager } = creditData;

    const ownerAddress = getAddress(owner);
    const ownersCreditAccounts = await getOwnersCreditAccounts(
      creditAccounts,
      creditAccountsToCreditManager,
      ownerAddress,
      networkId
    );

    const positions = await getCreditAccountPositions(
      ownersCreditAccounts,
      creditAccountsToCreditManager,
      networkId
    );

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    for (const position of positions) {
      const lendingElement = elementRegistry.addElementBorrowlend({
        label: 'LeveragedFarming',
      });

      for (const collateral of position.collateralTokens) {
        lendingElement.addSuppliedAsset({
          address: collateral.address,
          amount: collateral.rawBalance.toString(),
        });
      }

      lendingElement.addBorrowedAsset({
        address: position.borrowToken.address,
        amount: position.borrowToken.rawBalance.toString(),
      });
    }

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-leveraged-farming`,
    networkId,
    executor,
  };
}
