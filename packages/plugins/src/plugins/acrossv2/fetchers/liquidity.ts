import { Address } from 'viem';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Cache } from '../../../Cache';

import { cacheKey, PLATFORM_ID } from '../constants';

import { ElementRegistry } from '../../../utils/elementbuilder/ElementRegistry';

import { getBalances } from '../../../utils/evm/getBalances';

/**
 * Returns the liquidity positions for a given owner
 * @param owner - The address of the owner
 * @param cache - The cache instance
 * @returns The liquidity positions
 */
export const getLiquidityPositions = async (
  owner: Address,
  cache: Cache,
  networkId: EvmNetworkIdType
) => {
  const lpTokens = await cache.getItem<Address[]>(cacheKey.liquidityPools, {
    prefix: PLATFORM_ID,
    networkId,
  });

  if (!lpTokens || !lpTokens.length) return [];

  const balances = await getBalances(owner, lpTokens, networkId);

  const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

  for (let i = 0; i < lpTokens.length; i++) {
    if (!balances[i] || balances[i] === 0n) continue;

    const lpToken = lpTokens[i];
    const element = elementRegistry.addElementLiquidity({
      label: 'LiquidityPool',
      tags: ['Liquidity'],
    });

    const liquidity = element.addLiquidity();

    liquidity.addAsset({
      address: lpToken,
      amount: Number(balances[i]),
    });
  }

  return elementRegistry.getElements(cache);
};
