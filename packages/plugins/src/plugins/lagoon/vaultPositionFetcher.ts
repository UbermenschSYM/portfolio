import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { VAULT_POSITIONS_CACHE_KEY } from './constant';
import { LagoonVaultAppToken } from './types';
import { getEvmClient } from '../../utils/clients';
import { vaultAbi } from './abis';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import { ContractFunctionConfig, getAddress } from 'viem';
import { zeroBigInt } from '../../utils/misc/constants';

export default function getVaultPositionFetcher(
  networkId: EvmNetworkIdType,
  platformId: string
): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const client = getEvmClient(networkId);

    const vaultPositions = await cache.getItem<LagoonVaultAppToken[]>(
      VAULT_POSITIONS_CACHE_KEY,
      {
        prefix: platformId,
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
        functionName: 'pendingDepositRequest',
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
        functionName: 'pendingRedeemRequest',
        args: [0n, getAddress(owner)],
      } as const,
      {
        abi: vaultAbi,
        address: vault.appTokenAddress,
        functionName: 'maxRedeem',
        args: [getAddress(owner)],
      } as const,
      {
        abi: vaultAbi,
        address: vault.appTokenAddress,
        functionName: 'decimals',
      } as const,
      {
        abi: vaultAbi,
        address: vault.appTokenAddress,
        functionName: 'claimableDepositRequest',
        args: [0n, getAddress(owner)],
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

    vaultPositions.forEach((_call, i) => {
      const baseIndex = i * 7;
      const [
        pendingDepositRaw,
        maxMintRaw,
        balanceRaw,
        pendingRedeemRaw,
        maxRedeemRaw,
        decimalsRaw,
        claimableDepositRequestRaw,
      ] = [
        multicallResponse[baseIndex],
        multicallResponse[baseIndex + 1],
        multicallResponse[baseIndex + 2],
        multicallResponse[baseIndex + 3],
        multicallResponse[baseIndex + 4],
        multicallResponse[baseIndex + 5],
        multicallResponse[baseIndex + 6],
      ];

      if (
        !isSuccessful(pendingDepositRaw) ||
        !isSuccessful(maxMintRaw) ||
        !isSuccessful(balanceRaw) ||
        !isSuccessful(pendingRedeemRaw) ||
        !isSuccessful(maxRedeemRaw) ||
        !isSuccessful(decimalsRaw) ||
        !isSuccessful(claimableDepositRequestRaw)
      )
        return;

      if (
        pendingDepositRaw.result === zeroBigInt &&
        maxMintRaw.result === zeroBigInt &&
        balanceRaw.result === zeroBigInt &&
        pendingRedeemRaw.result === zeroBigInt &&
        maxRedeemRaw.result === zeroBigInt
      )
        return;

      const [underlyingAddress, conversionRateRaw] = [
        vaultPositions[i].underlyingAsset,
        vaultPositions[i].conversionRate,
      ];

      const underlyingAsset = underlyingAssetPrices.get(underlyingAddress);
      if (!underlyingAsset) return;

      const vaultDecimalsFactor = new BigNumber(10).pow(
        decimalsRaw.result.toString()
      );
      const [
        pendingDepositAmount,
        maxMintAmount,
        balanceAmount,
        pendingRedeemAmount,
        maxRedeemAmount,
        claimableDepositRequest,
      ] = [
        new BigNumber(pendingDepositRaw.result.toString()),
        new BigNumber(maxMintRaw.result.toString())
          .multipliedBy(conversionRateRaw)
          .dividedBy(vaultDecimalsFactor),
        new BigNumber(balanceRaw.result.toString())
          .multipliedBy(conversionRateRaw)
          .dividedBy(vaultDecimalsFactor),
        new BigNumber(pendingRedeemRaw.result.toString())
          .multipliedBy(conversionRateRaw)
          .dividedBy(vaultDecimalsFactor),
        new BigNumber(maxRedeemRaw.result.toString())
          .multipliedBy(conversionRateRaw)
          .dividedBy(vaultDecimalsFactor),
        new BigNumber(claimableDepositRequestRaw.result.toString())
      ];

      const depositRequestElement = registry
        .addElementLiquidity({
          label: 'Deposit',
          name: 'Deposit Request',
        })
        .addLiquidity();
      depositRequestElement.addAsset({
        address: underlyingAddress,
        amount: pendingDepositAmount.toString(),
      });

      if (maxMintAmount.isGreaterThan(0) && claimableDepositRequest.isGreaterThan(0)) {     
        const maxMintElement = registry
               .addElementLiquidity({
                 label: 'Deposit',
                 name: 'Claimable Shares',
               })
               .addLiquidity();
             maxMintElement.addAsset({
               address: underlyingAddress,
               amount: maxMintAmount.toString(),
             }); 
       }

      const balanceElement = registry
        .addElementLiquidity({
          label: 'Vault',
          name: 'Vault',
        })
        .addLiquidity();
      balanceElement.addAsset({
        address: underlyingAddress,
        amount: balanceAmount.toString(),
      });

      const redeemRequestElement = registry
        .addElementLiquidity({
          label: 'Deposit',
          name: 'Redeem Request',
        })
        .addLiquidity();
      redeemRequestElement.addAsset({
        address: underlyingAddress,
        amount: pendingRedeemAmount.toString(),
      });

      const maxRedeemElement = registry
        .addElementLiquidity({
          label: 'Deposit',
          name: 'Claimable Redeem Request',
        })
        .addLiquidity();
      maxRedeemElement.addAsset({
        address: underlyingAddress,
        amount: maxRedeemAmount.toString(),
      });
    });

    return registry.getElements(cache);
  };

  return {
    id: `${platformId}-${networkId}-vault-positions`,
    executor,
    networkId,
  };
}
