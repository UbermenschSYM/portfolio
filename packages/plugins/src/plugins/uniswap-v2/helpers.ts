import request, { gql } from 'graphql-request';

import BigNumber from 'bignumber.js';
import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { TheGraphUniV2Pair, UniV2Pair } from './types';
import { getEvmClient } from '../../utils/clients';
import { abi } from './abis';

export function getPairKey(version: string) {
  return `pools-${version.toLowerCase()}`;
}

export async function getPairsV2FromTheGraph(url: string, length = 1000) {
  const query = gql`
    {
      pairs(
        orderBy: reserveUSD
        first: ${length}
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
  const pairs = res.pairs as TheGraphUniV2Pair[];
  if (!pairs || !pairs.length) return [];
  return pairs;
}

export async function getPairsDetails(
  contracts: `0x${string}`[],
  networkId: EvmNetworkIdType
): Promise<UniV2Pair[]> {
  const client = getEvmClient(networkId);

  const contractToken0Base = {
    abi: [abi.token0],
    functionName: abi.token0.name,
  } as const;
  const contractToken1Base = {
    abi: [abi.token1],
    functionName: abi.token1.name,
  } as const;
  const contractReserveBase = {
    abi: [abi.reserves],
    functionName: abi.reserves.name,
  } as const;
  const totalSupplyBase = {
    abi: [abi.totalSupply],
    functionName: abi.totalSupply.name,
  } as const;
  const decimalsBase = {
    abi: [abi.decimals],
    functionName: abi.decimals.name,
  } as const;

  const token0Contracts = [];
  const token1Contracts = [];
  const reservesContracts = [];
  const totalSuppliesContracts = [];
  const decimalsContracts = [];
  const tokens0DecimalsContracts = [];
  const tokens1DecimalsContracts = [];
  for (const contract of contracts) {
    token0Contracts.push({ ...contractToken0Base, address: contract } as const);
    token1Contracts.push({ ...contractToken1Base, address: contract } as const);
    reservesContracts.push({
      ...contractReserveBase,
      address: contract,
    } as const);
    totalSuppliesContracts.push({
      ...totalSupplyBase,
      address: contract,
    } as const);
    decimalsContracts.push({
      ...decimalsBase,
      address: contract,
    } as const);
    tokens0DecimalsContracts.push({
      ...decimalsBase,
      address: contract,
    } as const);
    tokens1DecimalsContracts.push({
      ...decimalsBase,

      address: contract,
    } as const);
  }

  const [
    token0Res,
    token1Res,
    reservesRes,
    totalSuppliesRes,
    decimalsRes,
    tokens0DecimalsRes,
    tokens1DecimalsRes,
  ] = await Promise.all([
    client.multicall({ contracts: token0Contracts }),
    client.multicall({ contracts: token1Contracts }),
    client.multicall({ contracts: reservesContracts }),
    client.multicall({ contracts: totalSuppliesContracts }),
    client.multicall({ contracts: decimalsContracts }),
    client.multicall({ contracts: tokens0DecimalsContracts }),
    client.multicall({ contracts: tokens1DecimalsContracts }),
  ]);

  const pairs: UniV2Pair[] = [];
  for (let i = 0; i < contracts.length; i++) {
    const token0 = token0Res[i];
    const token1 = token1Res[i];
    const reserves = reservesRes[i];
    const totalSupply = totalSuppliesRes[i];
    const decimals = decimalsRes[i];
    const tokens0Decimals = tokens0DecimalsRes[i];
    const tokens1Decimals = tokens1DecimalsRes[i];
    if (
      token0.status === 'success' &&
      token1.status === 'success' &&
      totalSupply.status === 'success' &&
      decimals.status === 'success' &&
      reserves.status === 'success' &&
      tokens0Decimals.status === 'success' &&
      tokens1Decimals.status === 'success'
    ) {
      const tokensDecimalsRes = await client.multicall({
        contracts: [
          {
            ...decimalsBase,
            address: token0.result,
          },
          {
            ...decimalsBase,
            address: token1.result,
          },
        ],
      });

      const token0Decimals = tokensDecimalsRes[0].result;
      const token1Decimals = tokensDecimalsRes[1].result;

      pairs.push({
        id: contracts[i].toString(),
        reserve0: new BigNumber(reserves.result[0].toString())
          .dividedBy(10 ** (token0Decimals || 18))
          .toString(),
        reserve1: new BigNumber(reserves.result[1].toString())
          .dividedBy(10 ** (token1Decimals || 18))
          .toString(),
        totalSupply: new BigNumber(totalSupply.result.toString())
          .dividedBy(10 ** decimals.result)
          .toString(),
        token0: {
          id: token0.result,
        },
        token1: {
          id: token1.result,
        },
      });
    }
  }
  return pairs;
}
