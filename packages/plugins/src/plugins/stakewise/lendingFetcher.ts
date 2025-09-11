import { getAddress, MulticallResponse } from 'viem';
import { ethereumNativeAddress } from '@sonarwatch/portfolio-core';
import { Fetcher, FetcherExecutor } from '../../Fetcher';

import { Cache } from '../../Cache';
import {
  OS_TOKEN_ADDRESS,
  PLATFORM_ID,
  STAKEWISE_VAULTS_CACHE_PREFIX,
  StakewiseSupportedNetworkIds,
} from './constants';
import { getEvmClient } from '../../utils/clients';
import { stakewiseVaultABI } from './abis';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { zeroBigInt } from '../../utils/misc/constants';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { StakewiseVault } from './types';
import { isSuccessful } from '../../utils/octav/isSuccessful';

export function getLendingFetcher(
  networkId: StakewiseSupportedNetworkIds
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const ownerAddress = getAddress(owner);
    const client = getEvmClient(networkId);

    const enrichedVaults = await cache.getItem<StakewiseVault[]>(
      STAKEWISE_VAULTS_CACHE_PREFIX,
      {
        networkId,
        prefix: STAKEWISE_VAULTS_CACHE_PREFIX,
      }
    );
    if (!enrichedVaults?.length) return [];

    const userVaultPositionResponses = await client.multicall({
      contracts: enrichedVaults.flatMap((vault) => [
        {
          abi: stakewiseVaultABI,
          address: vault.address,
          functionName: 'getShares',
          args: [ownerAddress],
        },
        {
          abi: stakewiseVaultABI,
          address: vault.address,
          functionName: 'osTokenPositions',
          args: [ownerAddress],
        },
      ]),
    });

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    for (let i = 0; i < userVaultPositionResponses.length; i += 2) {
      const vault = enrichedVaults[i / 2];
      const getSharesResult = userVaultPositionResponses[
        i
      ] as MulticallResponse<bigint>;
      const osTokenPosResult = userVaultPositionResponses[
        i + 1
      ] as MulticallResponse<bigint>;

      if (!isSuccessful(getSharesResult) || !isSuccessful(osTokenPosResult)) {
        continue;
      }

      const lendingBalance =
        (getSharesResult.result * BigInt(vault.toAssetConversionRate)) /
        ethFactorBigInt;
      const borrowBalance = osTokenPosResult.result;

      if (lendingBalance === zeroBigInt && borrowBalance === zeroBigInt)
        continue;

      const element = elementRegistry.addElementBorrowlend({
        label: 'Lending',
        name: vault.name,
      });

      element.addSuppliedAsset({
        address: ethereumNativeAddress,
        amount: lendingBalance.toString(),
      });

      element.addBorrowedAsset({
        address: OS_TOKEN_ADDRESS,
        amount: borrowBalance.toString(),
      });
    }

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-lending`,
    networkId,
    executor,
  };
}
