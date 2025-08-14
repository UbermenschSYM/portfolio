import { formatAddress, NetworkId } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { platformId } from './constants';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { fetchPositionsForAddress } from './helpers';

const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const positions = await fetchPositionsForAddress(owner);

  if (!positions.length) return [];

  const registry = new ElementRegistry(NetworkId.starknet, platformId);

  for (const position of positions) {
    if (position.type === 'earn') {
      const element = registry.addElementBorrowlend({
        label: 'Deposit',
        name: `${position.pool.name} - ${position.type}`,
      });

      element.addSuppliedAsset({
        address: formatAddress(position.collateral.address, NetworkId.starknet),
        amount: position.collateral.value,
      });
    }

    if (position.type === 'borrow' || position.type === 'multiply') {
      const element = registry.addElementBorrowlend({
        label: position.type === 'borrow' ? 'Lending' : 'Leverage',
        name: `${position.pool.name} - ${position.type}`,
      });

      element.addSuppliedAsset({
        address: formatAddress(position.collateral.address, NetworkId.starknet),
        amount: position.collateral.value,
      });

      element.addBorrowedAsset({
        address: formatAddress(position.debt.address, NetworkId.starknet),
        amount: position.debt.value,
      });

      element.addSuppliedLtv(
        BigNumber(position.ltv.max.value)
          .shiftedBy(-position.ltv.max.decimals)
          .toNumber()
      );
    }
  }

  return registry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${platformId}-positions`,
  networkId: NetworkId.starknet,
  executor,
};

export default fetcher;
