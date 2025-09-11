import BigNumber from 'bignumber.js';
import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import request, { gql } from 'graphql-request';
import { Address, MulticallResponse } from 'viem';
import { TheGraphUniV2Pair, UniV2Pair } from './types';
import { getEvmClient } from '../../utils/clients';
import { abi } from './abis';
import { isSuccessful } from '../../utils/octav/isSuccessful';

export function getPairKey(version: string) {
  return `pools-${version.toLowerCase()}`;
}

/**
 * Get pairs from the graph
 * Uniswap v2 has more than 57 000 pairs, we don't want to fetch all of them
 * The 10 000 pair liquidity is around 2500$ and only 1-2-3 users, so we consider the other pairs as not liquid
 * @param url - The graph url
 * @returns The pairs
 */
export async function getPairsV2FromTheGraph(url: string) {
  const BATCH_SIZE = 1000;
  const MAX_PAIRS = 10000;
  let allPairs: TheGraphUniV2Pair[] = [];
  let skip = 0;

  while (allPairs.length < MAX_PAIRS) {
    const query = gql`
      {
        pairs(
          orderBy: reserveUSD
          first: ${BATCH_SIZE}
          skip: ${skip}
          orderDirection: desc
          where: { trackedReserveETH_not: "0" }
        ) {
          id
          reserve0
          reserve1
          totalSupply
          token0 {
            id
            decimals
          }
          token1 {
            id
            decimals
          }
        }
      }
    `;

    const res = await request<{ pairs: TheGraphUniV2Pair[] }>(url, query);
    const { pairs } = res;

    if (!pairs || pairs.length === 0) {
      break; // No more pairs to fetch
    }

    allPairs = [...allPairs, ...pairs];
    skip += BATCH_SIZE;
  }

  return allPairs.slice(0, MAX_PAIRS); // Ensure we don't exceed 10,000
}

export async function getPairsDetails(
  contracts: Address[],
  networkId: EvmNetworkIdType
): Promise<UniV2Pair[]> {
  const client = getEvmClient(networkId);

  const pairContracts = contracts.flatMap(
    (contract) =>
      [
        {
          abi: abi,
          functionName: 'token0',
          address: contract,
        },
        {
          abi: abi,
          functionName: 'token1',
          address: contract,
        },
        {
          abi: abi,
          functionName: 'getReserves',
          address: contract,
        },
        {
          abi: abi,
          functionName: 'totalSupply',
          address: contract,
        },
        {
          abi: abi,
          functionName: 'decimals',
          address: contract,
        },
      ] as const
  );

  const responses = await client.multicall({ contracts: pairContracts });

  const tokenAddressesSet = new Set<Address>();
  for (let i = 0; i < responses.length; i += 5) {
    const token0 = responses[i] as MulticallResponse<Address>;
    const token1 = responses[i + 1] as MulticallResponse<Address>;
    if (isSuccessful(token0)) tokenAddressesSet.add(token0.result);
    if (isSuccessful(token1)) tokenAddressesSet.add(token1.result);
  }

  const tokenAddrArr = Array.from(tokenAddressesSet);

  const decimalContracts = tokenAddrArr.map((addr) => ({
    abi: abi,
    functionName: 'decimals',
    address: addr,
  }));

  const decimalResponses = await client.multicall({
    contracts: decimalContracts,
  });
  const decimalMap = new Map<Address, number>();

  decimalResponses.forEach((resp, i) => {
    if (isSuccessful(resp))
      decimalMap.set(tokenAddrArr[i], resp.result as number);
  });

  const pairs: UniV2Pair[] = [];
  for (let i = 0; i < contracts.length; i++) {
    const contract = contracts[i];
    const baseIndex = i * 5;

    const token0 = responses[baseIndex] as MulticallResponse<Address>;
    const token1 = responses[baseIndex + 1] as MulticallResponse<Address>;
    const reserves = responses[baseIndex + 2] as MulticallResponse<
      [bigint, bigint, number]
    >;
    const totalSupply = responses[baseIndex + 3] as MulticallResponse<bigint>;
    const lpDecimals = responses[baseIndex + 4] as MulticallResponse<number>;

    if (
      !isSuccessful(token0) ||
      !isSuccessful(token1) ||
      !isSuccessful(totalSupply) ||
      !isSuccessful(lpDecimals) ||
      !isSuccessful(reserves)
    ) {
      continue;
    }

    const token0Decimals = decimalMap.get(token0.result);
    const token1Decimals = decimalMap.get(token1.result);

    if (token0Decimals == null || token1Decimals == null) continue;

    pairs.push({
      id: contract,
      reserve0: new BigNumber(reserves.result[0].toString())
        .shiftedBy(-token0Decimals)
        .toString(),
      reserve1: new BigNumber(reserves.result[1].toString())
        .shiftedBy(-token1Decimals)
        .toString(),
      totalSupply: new BigNumber(totalSupply.result.toString())
        .shiftedBy(-lpDecimals.result)
        .toString(),
      token0: {
        id: token0.result,
        decimals: token0Decimals,
      },
      token1: {
        id: token1.result,
        decimals: token1Decimals,
      },
    });
  }
  return pairs;
}
