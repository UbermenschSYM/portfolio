import {
  EvmNetworkIdType,
  TokenPriceSource,
  formatTokenAddress,
} from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { getPairsDetails, getPairsV2FromTheGraph } from './helpers';
import { getEvmClient } from '../../utils/clients';
import { abi } from './abis';
import { TheGraphUniV2Pair, UniV2Pair } from './types';
import { cacheKey } from './constants';
import getSourceWeight from '../../utils/misc/getSourceWeight';
import { isSuccessful } from '../../utils/octav/isSuccessful';

const maxPairsToFetch = 1000;

export default function getPoolsJob(
  networkId: EvmNetworkIdType,
  platformId: string,
  contractOrTheGraphUrl: string,
  version?: string,
  forcedPools?: `0x${string}`[]
): Job {
  const client = getEvmClient(networkId);

  const executor: JobExecutor = async (cache: Cache) => {
    let pairs: (UniV2Pair | TheGraphUniV2Pair)[] = [];
    if (contractOrTheGraphUrl.startsWith('0x')) {
      const contract = contractOrTheGraphUrl as `0x${string}`;

      const allPairsLength = await client.readContract({
        abi: [abi.allPairsLength],
        address: contract,
        functionName: abi.allPairsLength.name,
      });

      const end = Math.min(maxPairsToFetch, Number(allPairsLength));

      const allPairsRes = await client.multicall({
        contracts: Array.from({ length: Number(end) }, (_, i) => ({
          address: contract,
          abi: [abi.allPairs],
          functionName: abi.allPairs.name,
          args: [BigInt(i)],
        })),
      });

      const contracts = allPairsRes
        .filter(isSuccessful)
        .map((res) => res.result);

      if (forcedPools) contracts.push(...forcedPools);

      pairs = await getPairsDetails(contracts, networkId);
    } else if (
      contractOrTheGraphUrl.startsWith('https://gateway.thegraph.com/')
    ) {
      pairs = await getPairsV2FromTheGraph(contractOrTheGraphUrl);
    } else {
      return;
    }

    const tokenAddresses = [
      ...new Set(pairs.map((p) => [p.token0.id, p.token1.id]).flat()),
    ];
    const tokenPriceMap = await cache.getTokenPricesAsMap(
      tokenAddresses,
      networkId
    );

    const pairAddresses: string[] = [];
    const priceSources: TokenPriceSource[] = [];
    for (const pair of pairs) {
      const totalSupply = new BigNumber(pair.totalSupply);
      if (totalSupply.isZero()) continue;

      const reserve0 = new BigNumber(pair.reserve0);
      const reserve1 = new BigNumber(pair.reserve1);

      let tp0 = tokenPriceMap.get(pair.token0.id)?.price;
      let tp1 = tokenPriceMap.get(pair.token1.id)?.price;

      if (tp0 && !tp1 && !reserve1.isZero()) {
        tp1 = reserve0.times(tp0).div(reserve1).toNumber();
      }

      if (!tp0 && tp1 && !reserve0.isZero()) {
        tp0 = reserve1.times(tp1).div(reserve0).toNumber();
      }

      if (!tp0 || !tp1) continue;

      const tvl = reserve0.times(tp0).plus(reserve1.times(tp1));

      if (tvl.isLessThan(2000)) continue;

      const price = tvl.div(pair.totalSupply).toNumber();
      const lpAddress = formatTokenAddress(pair.id, networkId);

      const baseSource = {
        id: platformId,
        platformId,
        networkId,
        timestamp: Date.now(),
        weight: getSourceWeight(tvl),
      };

      const lpSource: TokenPriceSource = {
        ...baseSource,
        address: lpAddress,
        decimals: 18,
        price,
        elementName: version,
        underlyings: [
          // token0
          {
            networkId,
            address: formatTokenAddress(pair.token0.id, networkId),
            decimals: Number(pair.token0.decimals),
            price: tp0,
            amountPerLp: reserve0.div(totalSupply).toNumber(),
          },
          // token1
          {
            networkId,
            address: formatTokenAddress(pair.token1.id, networkId),
            decimals: Number(pair.token1.decimals),
            price: tp1,
            amountPerLp: reserve1.div(totalSupply).toNumber(),
          },
        ],
      };

      // If we save the token prices only as underlying of the lp token, they are not available for other position types
      const token0Source: TokenPriceSource = {
        ...baseSource,
        address: formatTokenAddress(pair.token0.id, networkId),
        decimals: Number(pair.token0.decimals),
        price: tp0,
      };
      const token1Source: TokenPriceSource = {
        ...baseSource,
        address: formatTokenAddress(pair.token1.id, networkId),
        decimals: Number(pair.token1.decimals),
        price: tp1,
      };

      priceSources.push(lpSource, token0Source, token1Source);
      pairAddresses.push(lpAddress);
    }

    await cache.setTokenPriceSources(priceSources);
    await cache.setItem(cacheKey, pairAddresses, {
      prefix: platformId,
      networkId,
    });
  };

  return {
    executor,
    id: `${platformId}-${networkId}-pools`,
    labels: ['normal'],
  };
}
