import { Address, ContractFunctionConfig, MulticallResult } from 'viem';
import { EvmClient } from '../../../utils/clients/types';
import { lpPoolABI } from '../abis';
import { V1PoolInfo } from '../types';

/**
 * Fetches metadata for Gearbox V1 LP pools.
 * Performs a 3-call multicall for each pool (dieselToken, dieselRate, underlyingToken),
 * and returns structured pool info, skipping errored responses.
 */
export async function getV1PoolsInfo(
  client: EvmClient,
  v1Pools: Address[]
): Promise<V1PoolInfo[]> {
  const poolInfoResponses = await client.multicall({
    contracts: v1Pools.flatMap<ContractFunctionConfig<typeof lpPoolABI>>(
      (poolAddress) => [
        {
          abi: lpPoolABI,
          address: poolAddress,
          functionName: 'dieselToken',
        },
        {
          abi: lpPoolABI,
          address: poolAddress,
          functionName: 'getDieselRate_RAY',
        },
        {
          abi: lpPoolABI,
          address: poolAddress,
          functionName: 'underlyingToken',
        },
      ]
    ),
  });

  const poolsWithInfo = [];

  for (let i = 0; i < poolInfoResponses.length; i += 3) {
    const poolIndex = i / 3;
    const [dieselTokenRes, dieselRateRes, underlyingTokenRes] = [
      poolInfoResponses[i] as MulticallResult<Address>,
      poolInfoResponses[i + 1] as MulticallResult<bigint>,
      poolInfoResponses[i + 2] as MulticallResult<Address>,
    ];

    if (dieselTokenRes.error || dieselRateRes.error || underlyingTokenRes.error)
      continue;

    poolsWithInfo.push({
      poolAddress: v1Pools[poolIndex],
      dieselToken: dieselTokenRes.result,
      dieselRate: dieselRateRes.result.toString(), // Must convert bigint to string for JSON serialization
      underlyingToken: underlyingTokenRes.result,
    });
  }

  return poolsWithInfo;
}
