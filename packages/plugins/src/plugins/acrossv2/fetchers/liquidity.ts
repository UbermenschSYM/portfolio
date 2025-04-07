import { Address } from 'viem';

import { getEvmClient } from '../../../utils/clients';
import { Cache } from '../../../Cache';

import { cacheKey, platformId } from '../constants';
import { abi } from '../abi';

import { ElementRegistry } from '../../../utils/elementbuilder/ElementRegistry';
import { LiquidityPoolInfos } from '../types';
import { chain } from '../../eigenlayer/constants';

/**
 * Returns the liquidity positions for a given owner
 * @param owner - The address of the owner
 * @param cache - The cache instance
 * @returns The liquidity positions
 */
export const getLiquidityPositions = async (owner: Address, cache: Cache) => {
  const client = getEvmClient(chain);

  const liquidityPoolInfos = await cache.getItem<LiquidityPoolInfos[]>(
    cacheKey.liquidityPools,
    {
      prefix: platformId,
      networkId: chain,
    }
  );

  if (!liquidityPoolInfos || !liquidityPoolInfos.length) return [];

  const balances = await client.multicall({
    contracts: liquidityPoolInfos.map((pool) => ({
      address: pool.pool,
      abi: [abi.balanceOf],
      functionName: abi.balanceOf.name,
      args: [owner],
    })),
  });

  const elementRegistry = new ElementRegistry(chain, platformId);

  for (let i = 0; i < liquidityPoolInfos.length; i++) {
    if (!balances[i].result || Number(balances[i].result) === 0) continue;

    const liquidityPoolInfo = liquidityPoolInfos[i];
    const element = elementRegistry.addElementLiquidity({
      label: 'LiquidityPool',
      tags: ['Liquidity'],
    });

    const liquidity = element.addLiquidity();

    liquidity.addAsset({
      address: liquidityPoolInfo.token,
      amount: Number(balances[i].result),
    });
  }

  return elementRegistry.getElements(cache);
};
