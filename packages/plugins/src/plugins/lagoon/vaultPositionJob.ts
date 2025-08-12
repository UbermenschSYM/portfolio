import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import { getEvmClient } from '../../utils/clients';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import {
  ONE_ETHER_IN_WEI,
  PLATFORM_ID,
  VAULT_POSITIONS_CACHE_KEY,
} from './constant';
import { getVaultAddresses } from './vaultAddressHelper';
import { vaultAbi } from './abis';
import { LagoonVaultAppToken } from './types';
import { ethFactorBigInt } from '../../utils/evm/constants';

export default function getVaultPositionJob(networkId: EvmNetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const vaultAddresses = await getVaultAddresses(networkId);

    const vaultPositionsRaw = await Promise.all(
      vaultAddresses.map(async (vaultAddresses) => {
        const [underlyingAsset, conversionRateRaw] = await client.multicall({
          contracts: [
            {
              abi: vaultAbi,
              address: vaultAddresses,
              functionName: 'asset',
            },
            {
              abi: vaultAbi,
              address: vaultAddresses,
              functionName: 'convertToAssets',
              args: [BigInt(ethFactorBigInt)],
            },
          ],
        });

        if (!isSuccessful(underlyingAsset) || !isSuccessful(conversionRateRaw))
          return null;

        return {
          appTokenAddress: vaultAddresses,
          underlyingAsset: underlyingAsset.result,
          conversionRate: new BigNumber(conversionRateRaw.result.toString()),
        };
      })
    );

    const vaultPositions = vaultPositionsRaw.filter(
      (p) => p !== null
    ) as LagoonVaultAppToken[];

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
