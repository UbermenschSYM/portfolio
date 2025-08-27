import BigNumber from 'bignumber.js';

import { EvmNetworkIdType, formatEvmAddress } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import { getEvmClient } from '../../utils/clients';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import { PLATFORM_ID, VAULT_POSITIONS_CACHE_KEY } from './constant';
import { getVaultAddresses } from './vaultAddressHelper';
import { vaultAbi } from './abis';
import { LagoonVaultAppToken } from './types';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { ContractFunctionConfig } from 'viem';

export default function getVaultPositionJob(networkId: EvmNetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const vaultAddresses = await getVaultAddresses(networkId);

    const vaultCalls = vaultAddresses.flatMap<
      ContractFunctionConfig<typeof vaultAbi>
    >((vaultAddress) => [
      {
        abi: vaultAbi,
        address: vaultAddress,
        functionName: 'asset',
      } as const,
      {
        abi: vaultAbi,
        address: vaultAddress,
        functionName: 'convertToAssets',
        args: [BigInt(ethFactorBigInt)],
      } as const,
      {
        abi: vaultAbi,
        address: vaultAddress,
        functionName: 'totalSupply',
      } as const,
    ]);

    const multicallResponse = await client.multicall({
      contracts: vaultCalls,
    });

    if (multicallResponse.length !== vaultCalls.length) {
      throw new Error(
        `Multicall response length (${multicallResponse.length}) does not match request (${vaultCalls.length}).`
      );
    }

    const vaultPositions = vaultAddresses
      .map((vaultAddress, i) => {
        const baseIndex = i * 3;
        const [underlyingAsset, conversionRateRaw, totalSupplyRaw] = [
          multicallResponse[baseIndex],
          multicallResponse[baseIndex + 1],
          multicallResponse[baseIndex + 2],
        ];

        if (!isSuccessful(underlyingAsset) || !isSuccessful(conversionRateRaw) || !isSuccessful(totalSupplyRaw))
          return null;

        if (totalSupplyRaw.result.toString() === '0') return null;

        return {
          appTokenAddress: formatEvmAddress(vaultAddress),
          underlyingAsset: formatEvmAddress(underlyingAsset.result.toString()),
          conversionRate: new BigNumber(conversionRateRaw.result.toString()),
        };
      })
      .filter((p) => p !== null) as LagoonVaultAppToken[];

    await cache.setItem(VAULT_POSITIONS_CACHE_KEY, vaultPositions, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-vault-positions`,
    executor,
    labels: ['normal'],
  };
}
