import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { PLATFORM_ID, VAULT_POSITIONS_CACHE_KEY } from './constant';
import { LagoonVaultAppToken } from './types';
import { getEvmClient } from '../../utils/clients';
import { vaultAbi } from './abis';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import { ContractFunctionConfig, getAddress } from 'viem';

export default function getVaultPositionFetcher(
  networkId: EvmNetworkIdType,
  platformId: string
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const client = getEvmClient(networkId);

    const vaultPositions = await cache.getItem<LagoonVaultAppToken[]>(
      VAULT_POSITIONS_CACHE_KEY,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );
    if (!vaultPositions || vaultPositions.length === 0)
      throw new Error('No vault positions found');

    const underlyingAssetPrices = await cache.getTokenPricesAsMap(
      vaultPositions.map((r) => r.underlyingAsset),
      networkId
    );

    const registry = new ElementRegistry(networkId, platformId);

    const vaultCalls = vaultPositions.flatMap<
      ContractFunctionConfig<typeof vaultAbi>
    >((vault) => [
      {
        abi: vaultAbi,
        address: vault.appTokenAddress,
        functionName: 'claimableDepositRequest',
        args: [0n, getAddress(owner)],
      } as const,
      {
        abi: vaultAbi,
        address: vault.appTokenAddress,
        functionName: 'maxMint',
        args: [getAddress(owner)],
      } as const,
      {
        abi: vaultAbi,
        address: vault.appTokenAddress,
        functionName: 'balanceOf',
        args: [getAddress(owner)],
      } as const,
      {
        abi: vaultAbi,
        address: vault.appTokenAddress,
        functionName: 'claimableRedeemRequest',
        args: [0n, getAddress(owner)],
      } as const,
      {
        abi: vaultAbi,
        address: vault.appTokenAddress,
        functionName: 'maxRedeem',
        args: [getAddress(owner)],
      } as const,
    ]);

    const multicallResponse = await client.multicall({
      contracts: vaultCalls,
    });

    for (let i = 0; i < vaultPositions.length; i++) {
      const baseIndex = i * 3;
      const [
        pendingDepositRaw,
        maxMintRaw,
        balanceRaw,
        pendingRedeemRaw,
        maxRedeemRaw,
      ] = [
        multicallResponse[baseIndex],
        multicallResponse[baseIndex + 1],
        multicallResponse[baseIndex + 2],
        multicallResponse[baseIndex + 3],
        multicallResponse[baseIndex + 4],
      ];

      if (
        !isSuccessful(pendingDepositRaw) ||
        !isSuccessful(maxMintRaw) ||
        !isSuccessful(balanceRaw) ||
        !isSuccessful(pendingRedeemRaw) ||
        !isSuccessful(maxRedeemRaw)
      )
        continue;

      const [underlyingAddress, conversionRateRaw] = [
        vaultPositions[i].underlyingAsset,
        vaultPositions[i].conversionRate,
      ];

      const underlyingAsset = underlyingAssetPrices.get(underlyingAddress);
      if (!underlyingAsset) continue;

      const underlyingAmount = new BigNumber(balanceRaw.result.toString())
        .multipliedBy(conversionRateRaw)
        .dividedBy(10 ** underlyingAsset.decimals);

      const claimableDepositRequestAmount = new BigNumber(
        pendingDepositRaw.result.toString()
      )
        .multipliedBy(conversionRateRaw)
        .dividedBy(10 ** underlyingAsset.decimals);

      const claimableRedeemRequestAmount = new BigNumber(
        pendingRedeemRaw.result.toString()
      )
        .multipliedBy(conversionRateRaw)
        .dividedBy(10 ** underlyingAsset.decimals);

      const element = registry
        .addElementLiquidity({
          label: 'Vault',
          name: 'Vault',
        })
        .addLiquidity();

      element.addAsset({
        address: underlyingAddress,
        amount: underlyingAmount.toString(),
      });

      const depositElement = registry
        .addElementLiquidity({
          label: 'Deposit',
          name: 'Deposit Request',
        })
        .addLiquidity();

      depositElement.addAsset({
        address: underlyingAddress,
        amount: claimableDepositRequestAmount.toString(),
      });

      const redeemElement = registry
        .addElementLiquidity({
          label: 'Staked',
          name: 'Redeem Request',
        })
        .addLiquidity();

      redeemElement.addAsset({
        address: underlyingAddress,
        amount: claimableRedeemRequestAmount.toString(),
      });
    }

    return registry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-vault-positions`,
    executor,
    networkId,
  };
}
