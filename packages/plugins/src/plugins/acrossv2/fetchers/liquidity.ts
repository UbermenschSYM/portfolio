import { Address } from 'viem';

import { Cache } from '../../../Cache';

import { cacheKey, platformId } from '../constants';

import { ElementRegistry } from '../../../utils/elementbuilder/ElementRegistry';
import { LiquidityPoolInfos } from '../types';

import { getBalances } from '../../../utils/evm/getBalances';
import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';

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
  const liquidityPoolInfos = await cache.getItem<LiquidityPoolInfos[]>(
    cacheKey.liquidityPools,
    {
      prefix: platformId,
      networkId,
    }
  );

  if (!liquidityPoolInfos || !liquidityPoolInfos.length) return [];

  const balances = await getBalances(
    owner,
    liquidityPoolInfos.map((pool) => pool.pool),
    networkId
  );

  const elementRegistry = new ElementRegistry(networkId, platformId);

  for (let i = 0; i < liquidityPoolInfos.length; i++) {
    if (!balances[i] || balances[i] === 0n) continue;

    const liquidityPoolInfo = liquidityPoolInfos[i];
    const element = elementRegistry.addElementLiquidity({
      label: 'LiquidityPool',
      tags: ['Liquidity'],
    });

    const liquidity = element.addLiquidity();

    liquidity.addAsset({
      address: liquidityPoolInfo.token,
      amount: Number(balances[i]),
    });
  }

  return elementRegistry.getElements(cache);
};
