import { getAddress, MulticallResponse } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';

import { Cache } from '../../Cache';
import {
  GEARBOX_FARMING_POOLS_PREFIX,
  GearboxNetworkIdType,
  PLATFORM_ID,
} from './constants';
import { getEvmClient } from '../../utils/clients';
import { farmingPoolABI } from './abis';
import { zeroBigInt } from '../../utils/misc/constants';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { EnrichedFarmingPool } from './types';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { isSuccessful } from '../../utils/octav/isSuccessful';

export function farmingFetcher(networkId: GearboxNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const farmingPools = await cache.getItem<EnrichedFarmingPool[]>(
      GEARBOX_FARMING_POOLS_PREFIX,
      {
        networkId,
        prefix: GEARBOX_FARMING_POOLS_PREFIX,
      }
    );

    if (!farmingPools?.length) return [];

    const client = getEvmClient(networkId);
    const ownerAddress = getAddress(owner);

    const farmingResponses = await client.multicall({
      contracts: farmingPools.flatMap((pool) => [
        {
          abi: farmingPoolABI,
          address: pool.poolAddress,
          functionName: 'balanceOf',
          args: [ownerAddress],
        },
        {
          abi: farmingPoolABI,
          address: pool.poolAddress,
          functionName: 'farmed',
          args: [ownerAddress],
        },
      ]),
    });

    const farmingPositions = [];

    for (let i = 0; i < farmingResponses.length; i += 2) {
      const pool = farmingPools[i / 2];
      const balanceRes = farmingResponses[i] as MulticallResponse<bigint>;
      const farmedRes = farmingResponses[i + 1] as MulticallResponse<bigint>;

      if (!isSuccessful(balanceRes) || !isSuccessful(farmedRes)) continue;

      const shares = balanceRes.result;
      const rewardBalance = farmedRes.result;

      if (shares === zeroBigInt && rewardBalance === zeroBigInt) continue;

      const underlyingBalance =
        (shares * BigInt(pool.conversionRate)) / ethFactorBigInt;

      if (underlyingBalance === zeroBigInt) continue;

      farmingPositions.push({
        ...pool,
        shares,
        rewardBalance,
        underlyingBalance,
      });
    }

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

    for (const position of farmingPositions) {
      const element = elementRegistry
        .addElementLiquidity({
          label: 'Farming',
          name: position.name,
          platformId: PLATFORM_ID,
        })
        .addLiquidity();

      element.addAsset({
        address: position.underlyingAsset,
        amount: position.underlyingBalance.toString(),
      });

      element.addRewardAsset({
        address: position.rewardsToken,
        amount: position.rewardBalance.toString(),
      });
    }

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-farming`,
    networkId,
    executor,
  };
}
