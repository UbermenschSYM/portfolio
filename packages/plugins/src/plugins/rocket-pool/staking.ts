import { Address } from 'viem';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getBalances } from '../../utils/evm/getBalances';
import { platformId, rocketPoolStakingAddresses } from './constants';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { Cache } from '../../Cache';

/**
 * Returns the staking positions for a given owner
 * @param owner - The address of the owner
 * @param cache - The cache instance
 * @returns The staking positions
 */
export const getStakingPositions = async (
  owner: Address,
  cache: Cache,
  networkId: EvmNetworkIdType
) => {
  const balances = await getBalances(
    owner,
    rocketPoolStakingAddresses.map((address) => address.address),
    networkId
  );

  const hasPositions = balances.some((balance) => balance !== 0n);

  if (!hasPositions) return [];

  const elementRegistry = new ElementRegistry(networkId, platformId);

  for (let i = 0; i < rocketPoolStakingAddresses.length; i++) {
    if (balances[i] === 0n) continue;

    const { token } = rocketPoolStakingAddresses[i];
    const element = elementRegistry.addElementLiquidity({
      label: 'Staked',
      tags: ['Staking'],
    });

    const balance = balances[i];

    const farming = element.addLiquidity();

    farming.addAsset({
      address: token,
      amount: Number(balance),
    });
  }

  return elementRegistry.getElements(cache);
};
