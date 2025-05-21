import { Address, getAddress } from 'viem';
import { Fetcher, FetcherExecutor } from '../../Fetcher';

import { Cache } from '../../Cache';
import { KittenswapNetworkIdType, PLATFORM_ID } from './constants';

import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { getEvmClient } from '../../utils/clients';
import { cacheKey } from '../uniswap-v2/constants';
import { getBalances } from '../../utils/evm/getBalances';
import { zeroBigInt } from '../../utils/misc/constants';
import { buildV2RewardCalls } from './helpers';
import { ethFactorBigInt } from '../../utils/evm/constants';

export function getV2PositionsFetcher(
  networkId: KittenswapNetworkIdType
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);
    const client = getEvmClient(networkId);
    const pairsV2 = await cache.getItem<string[]>(cacheKey, {
      prefix: PLATFORM_ID,
      networkId,
    });
    if (!pairsV2?.length) {
      throw new Error('No v2 pairs found in cache');
    }

    const uniqueAddresses = [...new Set(pairsV2)];
    const balances = await getBalances(
      ownerAddress,
      uniqueAddresses,
      networkId
    );

    const userPools = uniqueAddresses
      .map((address, index) => ({
        balance: balances[index],
        pairAddress: getAddress(address),
      }))
      .filter(({ balance }) => balance && balance !== zeroBigInt) as {
      balance: bigint;
      pairAddress: Address;
    }[];

    const [tokenPriceMap, rewardsResponses] = await Promise.all([
      cache.getTokenPricesAsMap(
        userPools.map(({ pairAddress }) => pairAddress),
        networkId
      ),
      client.multicall({
        contracts: userPools.flatMap(({ pairAddress }) =>
          buildV2RewardCalls(pairAddress, ownerAddress)
        ),
      }),
    ]);

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    const userPoolsWithRewards = [];
    for (let i = 0; i < userPools.length; i++) {
      const { balance, pairAddress } = userPools[i];
      const offset = i * 6;

      const results = rewardsResponses.slice(offset, offset + 6);
      if (
        results.length < 6 ||
        results.some((r) => r.error || r.result == null)
      )
        continue;

      const [
        supplyIndex0,
        supplyIndex1,
        index0,
        index1,
        reward0Initial,
        reward1Initial,
      ] = results.map((r) => r.result as bigint);

      let reward0 = reward0Initial;
      let reward1 = reward1Initial;

      if (balance > zeroBigInt) {
        const delta0 = index0 - supplyIndex0;
        const delta1 = index1 - supplyIndex1;

        if (delta0 > zeroBigInt) {
          /* 
            delta0 represents how much reward has been added per LP token since the user's last update.
            It's stored in 1e18 fixed-point format (to simulate decimals).
            We multiply the user's LP balance by delta0 to get the total reward they've earned,
            then divide by 1e18 (ethFactorBigInt) to convert back to a real token amount.
            the ethFactorBigInt we are dividing by has nothing to do with the tokens decimals
          */
          reward0 += (balance * delta0) / ethFactorBigInt;
        }
        if (delta1 > zeroBigInt) {
          reward1 += (balance * delta1) / ethFactorBigInt;
        }

        userPoolsWithRewards.push({
          pairAddress,
          balance,
          reward0,
          reward1,
        });
      }
    }

    userPoolsWithRewards.forEach((pool) => {
      const liquidity = elementRegistry
        .addElementLiquidity({
          name: 'Standard Liquidity',
          label: 'LiquidityPool',
        })
        .addLiquidity();

      liquidity.addAsset({
        address: pool.pairAddress,
        amount: pool.balance.toString(),
      });

      const tokenPrice = tokenPriceMap.get(pool.pairAddress);
      if (tokenPrice?.underlyings?.length !== 2) {
        return;
      }
      const [token0, token1] = tokenPrice.underlyings;

      liquidity.addRewardAsset({
        address: token0.address,
        amount: pool.reward0.toString(),
      });
      liquidity.addRewardAsset({
        address: token1.address,
        amount: pool.reward1.toString(),
      });
    });

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-v2-positions`,
    networkId,
    executor,
  };
}
