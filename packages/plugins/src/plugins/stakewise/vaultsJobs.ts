import { ContractFunctionConfig, MulticallResult } from 'viem';
import { Job, JobExecutor } from '../../Job';

import { Cache } from '../../Cache';
import {
  PLATFORM_ID,
  STAKEWISE_VAULTS_CACHE_PREFIX,
  StakewiseSupportedNetworkIds,
} from './constants';
import { getEvmClient } from '../../utils/clients';
import { getStakewiseVaults } from './subgraph';
import { stakewiseVaultABI } from './abis';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { zeroBigInt } from '../../utils/misc/constants';
import { StakewiseVault } from './types';

export function getVaultsJob(networkId: StakewiseSupportedNetworkIds): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const vaults = await getStakewiseVaults();

    const conversionRatesResponse = (await client.multicall({
      contracts: vaults.map<ContractFunctionConfig<typeof stakewiseVaultABI>>(
        (vault) => ({
          abi: stakewiseVaultABI,
          address: vault.address,
          functionName: 'convertToAssets',
          args: [ethFactorBigInt],
        })
      ),
    })) as MulticallResult<bigint>[];

    const enrichedVaults: StakewiseVault[] = conversionRatesResponse
      .map((res, i) => ({
        ...vaults[i],
        // conversion rate must be string for JSON serialization
        toAssetConversionRate: res.error
          ? zeroBigInt.toString()
          : res.result.toString(),
      }))
      .filter((v) => v.toAssetConversionRate !== zeroBigInt.toString());

    await cache.setItem(STAKEWISE_VAULTS_CACHE_PREFIX, enrichedVaults, {
      prefix: STAKEWISE_VAULTS_CACHE_PREFIX,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-vaults`,
    executor,
    labels: ['normal'],
  };
}
