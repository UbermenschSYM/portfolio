import { Address, MulticallResponse } from 'viem';
import { EnrichedYieldPool } from '../types';
import { EvmClient } from '../../../utils/clients/types';
import { yieldPoolV3ABI } from '../abis';
import { ethFactorBigInt } from '../../../utils/evm/constants';
import { isSuccessful } from '../../../utils/octav/isSuccessful';

export async function getV3PoolsInfo(
  client: EvmClient,
  yieldPools: Address[]
): Promise<EnrichedYieldPool[]> {
  const responses = await client.multicall({
    contracts: yieldPools.flatMap((pool) => [
      {
        abi: yieldPoolV3ABI,
        address: pool,
        functionName: 'asset',
      },
      {
        abi: yieldPoolV3ABI,
        address: pool,
        functionName: 'name',
      },
      {
        abi: yieldPoolV3ABI,
        address: pool,
        functionName: 'convertToAssets',
        args: [ethFactorBigInt],
      },
    ]),
  });

  const enrichedYieldPools: EnrichedYieldPool[] = [];

  for (let i = 0; i < responses.length; i += 3) {
    const poolIndex = i / 3;
    const assetRes = responses[i] as MulticallResponse<Address>;
    const nameRes = responses[i + 1] as MulticallResponse<string>;
    const convertRes = responses[i + 2] as MulticallResponse<bigint>;

    if (
      !isSuccessful(assetRes) ||
      !isSuccessful(nameRes) ||
      !isSuccessful(convertRes)
    )
      continue;

    enrichedYieldPools.push({
      poolAddress: yieldPools[poolIndex],
      asset: assetRes.result,
      name: nameRes.result,
      conversionRate: convertRes.result.toString(), // convert bigint to string for JSON serialization,
    });
  }

  return enrichedYieldPools;
}
