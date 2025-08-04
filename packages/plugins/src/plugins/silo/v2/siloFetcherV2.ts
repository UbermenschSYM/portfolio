import { EvmNetworkIdType, PortfolioElement } from '@sonarwatch/portfolio-core';
import { ContractFunctionConfig, getAddress } from 'viem';
import { Cache } from '../../../Cache';
import { Fetcher, FetcherExecutor } from '../../../Fetcher';
import { SiloMarketV2 } from '../types';
import {
  PLATFORM_ID,
  SILO_MARKETS_V2_KEY,
  V2_LENS_ADDRESS_BY_NETWORK_MAP,
} from '../constants';
import { getEvmClient } from '../../../utils/clients';
import { ElementRegistry } from '../../../utils/elementbuilder/ElementRegistry';
import { lensV2Abi } from '../abis';
import { isSuccessful } from '../../../utils/octav/isSuccessful';
import { zeroBigInt } from '../../../utils/misc/constants';

function fetcher(networkId: EvmNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (
    owner: string,
    cache: Cache
  ): Promise<PortfolioElement[]> => {
    const ownerAddress = getAddress(owner);
    const pools = await cache.getItem<SiloMarketV2[]>(SILO_MARKETS_V2_KEY, {
      prefix: PLATFORM_ID,
      networkId,
    });
    if (!pools) throw new Error('No pools found for Silo V2');

    const client = getEvmClient(networkId);
    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);

    const lensAddress = V2_LENS_ADDRESS_BY_NETWORK_MAP.get(networkId);

    if (!lensAddress) {
      throw new Error(`Lens address not found for network ${networkId}`);
    }

    const poolCalls = pools.flatMap<ContractFunctionConfig<typeof lensV2Abi>>(
      (pool) => [
        {
          address: lensAddress,
          abi: lensV2Abi,
          functionName: 'collateralBalanceOfUnderlying',
          args: [getAddress(pool.market1.id), ownerAddress],
        } as const,
        {
          address: lensAddress,
          abi: lensV2Abi,
          functionName: 'collateralBalanceOfUnderlying',
          args: [getAddress(pool.market2.id), ownerAddress],
        } as const,
        {
          address: lensAddress,
          abi: lensV2Abi,
          functionName: 'debtBalanceOfUnderlying',
          args: [getAddress(pool.market1.id), ownerAddress],
        } as const,
        {
          address: lensAddress,
          abi: lensV2Abi,
          functionName: 'debtBalanceOfUnderlying',
          args: [getAddress(pool.market2.id), ownerAddress],
        } as const,
      ]
    );

    const multicallResponse = await client.multicall({
      contracts: poolCalls,
    });

    pools.forEach((pool, i) => {
      const baseIndex = i * 4; // Each pool has 4 calls
      const collateralRes1 = multicallResponse[baseIndex];
      const collateralRes2 = multicallResponse[baseIndex + 1];
      const debtRes1 = multicallResponse[baseIndex + 2];
      const debtRes2 = multicallResponse[baseIndex + 3];

      if (
        !isSuccessful(collateralRes1) ||
        !isSuccessful(collateralRes2) ||
        !isSuccessful(debtRes1) ||
        !isSuccessful(debtRes2)
      ) {
        return;
      }

      if (
        collateralRes1.result === zeroBigInt &&
        collateralRes2.result === zeroBigInt &&
        debtRes1.result === zeroBigInt &&
        debtRes2.result === zeroBigInt
      ) {
        return;
      }

      const element = elementRegistry.addElementBorrowlend({
        label: 'Lending',
      });

      element.addSuppliedAsset({
        address: getAddress(pool.asset1.id),
        amount: collateralRes1.result.toString(),
      });

      element.addSuppliedAsset({
        address: getAddress(pool.asset2.id),
        amount: collateralRes2.result.toString(),
      });

      element.addBorrowedAsset({
        address: getAddress(pool.asset1.id),
        amount: debtRes1.result.toString(),
      });

      element.addBorrowedAsset({
        address: getAddress(pool.asset2.id),
        amount: debtRes2.result.toString(),
      });
    });

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-positions-v2`,
    networkId,
    executor,
  };
}

export default fetcher;
