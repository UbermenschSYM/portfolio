import {
  EvmNetworkIdType,
  TokenPrice,
  TokenPriceSource,
  TokenPriceUnderlying,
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

const maxPairsToFetch = 100;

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

      const allPairsContractBase = {
        address: contract,
        abi: [abi.allPairs],
        functionName: abi.allPairs.name,
      } as const;

      const allPairsContracts = [];
      for (let pid = BigInt(0); pid < end; pid++) {
        allPairsContracts.push({
          ...allPairsContractBase,
          args: [pid],
        } as const);
      }

      const allPairsRes = await client.multicall({
        contracts: allPairsContracts,
      });

      const contracts = allPairsRes
        .map((res) => (res.status === 'success' ? res.result : []))
        .flat();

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
    const tokenPrices = await cache.getTokenPrices(tokenAddresses, networkId);
    const tokenPricesByAddress: Map<string, TokenPrice> = new Map();
    tokenPrices.forEach((tp) => {
      if (!tp) return;
      tokenPricesByAddress.set(tp.address, tp);
    });

    const pairAddresses: string[] = [];
    for (let i = 0; i < pairs.length; i++) {
      const pair = pairs[i];

      const underlyingsTokens = [
        [pair.token0.id, pair.reserve0],
        [pair.token1.id, pair.reserve1],
      ] as const;
      const underlyings: TokenPriceUnderlying[] = [];
      let tvl = new BigNumber(0);
      for (let j = 0; j < underlyingsTokens.length; j++) {
        const [address, amount] = underlyingsTokens[j];
        const fAddress = formatTokenAddress(address, networkId);
        const tokenPrice = tokenPricesByAddress.get(fAddress);
        if (!tokenPrice) break;
        tvl = tvl.plus(new BigNumber(amount).times(tokenPrice.price));
        underlyings.push({
          networkId,
          address: fAddress,
          decimals: tokenPrice.decimals,
          price: tokenPrice.price,
          amountPerLp: new BigNumber(amount).div(pair.totalSupply).toNumber(),
        });
      }
      if (underlyings.length !== underlyingsTokens.length) continue;

      const price = tvl.div(pair.totalSupply).toNumber();
      const lpAddress = formatTokenAddress(pair.id, networkId);
      const source: TokenPriceSource = {
        id: platformId,
        address: lpAddress,
        decimals: 18,
        networkId,
        platformId,
        price,
        timestamp: Date.now(),
        weight: getSourceWeight(tvl),
        elementName: version,
        underlyings,
      };
      await cache.setTokenPriceSource(source);
      pairAddresses.push(lpAddress);
    }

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
