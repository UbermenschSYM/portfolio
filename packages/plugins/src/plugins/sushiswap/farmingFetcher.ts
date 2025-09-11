import { EvmNetworkIdType, PortfolioElement } from '@sonarwatch/portfolio-core';
import {
  Address,
  getAddress,
  MulticallResponse,
  ReadContractReturnType,
} from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { PLATFORM_ID, FARMING_POOLS_KEY, SUSHI_TOKEN } from './constants';
import { farmingAbi } from './abis';
import { FarmingPool } from './types';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { zeroBigInt } from '../../utils/misc/constants';

/**
 * This fetcher fetches the MasterChef V1 and V2 pools to get the balances of the LP tokens and the rewards.
 * @param networkId - The network ID
 * @returns The fetcher
 */
export function getFarmingFetcher(networkId: EvmNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (
    owner: string,
    cache: Cache
  ): Promise<PortfolioElement[]> => {
    const poolsByMasterChef = await cache.getItem<{
      [key: Address]: FarmingPool[];
    }>(FARMING_POOLS_KEY, {
      prefix: PLATFORM_ID,
      networkId,
    });
    if (!poolsByMasterChef) return [];

    const client = getEvmClient(networkId);
    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    const ownerAddress = getAddress(owner);

    // Process each MasterChef's pools
    for (const [masterChefAddress, masterChefPools] of Object.entries(
      poolsByMasterChef
    ) as [Address, FarmingPool[]][]) {
      const poolsWithRewarders = masterChefPools.filter(
        (pool) => pool.rewarder
      );

      const userInfoCalls = masterChefPools.map((pool) => ({
        address: masterChefAddress,
        abi: farmingAbi,
        functionName: 'userInfo',
        args: [BigInt(pool.pid), ownerAddress],
      }));

      const pendingSushiCalls = masterChefPools.map((pool) => ({
        address: masterChefAddress,
        abi: farmingAbi,
        functionName: 'pendingSushi',
        args: [BigInt(pool.pid), ownerAddress],
      }));

      const pendingTokensCalls = poolsWithRewarders.map((pool) => ({
        address: pool.rewarder as Address,
        abi: farmingAbi,
        functionName: 'pendingTokens',
        args: [BigInt(pool.pid), ownerAddress, zeroBigInt],
      }));

      const results = await client.multicall({
        contracts: [
          ...userInfoCalls,
          ...pendingSushiCalls,
          ...pendingTokensCalls,
        ],
      });

      for (let i = 0; i < masterChefPools.length; i++) {
        const pool = masterChefPools[i];
        const userInfoRes = results[i] as MulticallResponse<
          ReadContractReturnType<typeof farmingAbi, 'userInfo'>
        >;
        const pendingSushiRes = results[
          i + masterChefPools.length
        ] as MulticallResponse<bigint>;
        const pendingTokensRes = pool.rewarder
          ? (results[
              2 * masterChefPools.length +
                poolsWithRewarders.findIndex((r) => r.pid === pool.pid)
            ] as MulticallResponse<
              ReadContractReturnType<typeof farmingAbi, 'pendingTokens'>
            >)
          : null;

        if (
          userInfoRes.status !== 'success' ||
          pendingSushiRes.status !== 'success'
        )
          continue;

        const [amount] = userInfoRes.result;
        if (amount === zeroBigInt && !pool.rewarder) continue;

        const element = elementRegistry.addElementLiquidity({
          label: 'Farming',
        });

        const farming = element.addLiquidity();

        // Add staked LP token
        farming.addAsset({
          address: pool.lpToken,
          amount: amount.toString(),
        });

        // Add SUSHI rewards
        const pendingSushi = pendingSushiRes.result;
        if (pendingSushi > zeroBigInt) {
          farming.addRewardAsset({
            address: SUSHI_TOKEN,
            amount: pendingSushi.toString(),
          });
        }

        // Add additional rewards if present
        if (
          pool.rewarder &&
          pendingTokensRes &&
          pendingTokensRes.status === 'success'
        ) {
          const [rewardTokens, rewardAmounts] = pendingTokensRes.result;

          // Add each reward token and its amount
          Array.from(rewardTokens).forEach((token: Address, idx: number) => {
            const rewardAmount = rewardAmounts[idx];
            if (rewardAmount > zeroBigInt) {
              farming.addRewardAsset({
                address: token,
                amount: rewardAmount.toString(),
              });
            }
          });
        }
      }
    }

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-farming`,
    networkId,
    executor,
  };
}
