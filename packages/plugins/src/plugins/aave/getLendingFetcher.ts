import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { fetchLendingForAddress, getProxyInfo } from './helpers';
import { Fetcher } from '../../Fetcher';
import { getDSA } from '../../utils/evm/getDSA';
import { fetchLendingForAddressV3 } from './helpersV3';
import { AddressWithSource, LendingConfig } from './types';
import { getProxyAddress } from '../maker/helper';
import { getSummerFiVaultsForAddress } from '../summerfi/helper';

export default function getLendingFetcher(
  networkId: EvmNetworkIdType,
  platformId: string,
  version: LendingConfig['version'],
  configsMap: Map<EvmNetworkIdType, LendingConfig[]>
): Fetcher {
  const executor = async (owner: string, cache: Cache) => {
    const configs = configsMap.get(networkId);
    if (!configs || !configs.length) return [];

    const ownerAddress = getAddress(owner);
    const instadappDSA = getDSA(networkId);
    const addressesWithSource: AddressWithSource[] = [
      { address: ownerAddress },
    ];

    // This protocol uses proxies for lending
    const [instadappAccounts, makerProxyAddress, userVaults] =
      await Promise.all([
        instadappDSA.getAccounts(ownerAddress),
        getProxyAddress(ownerAddress, networkId),
        getSummerFiVaultsForAddress(ownerAddress, cache),
      ]);

    addressesWithSource.push(
      ...instadappAccounts.map((acc) => ({
        address: getAddress(acc.address),
        proxy: 'instadapp',
      })),
      ...userVaults.map((vault) => ({
        address: vault,
        proxy: 'spark',
      }))
    );

    if (makerProxyAddress) {
      addressesWithSource.push({
        address: makerProxyAddress,
        proxy: 'maker',
      });
    }

    const promises = addressesWithSource.map(({ address, proxy }) => {
      if (version === 3) {
        return fetchLendingForAddressV3(
          address,
          networkId,
          configs,
          cache,
          platformId,
          getProxyInfo(address, proxy)
        );
      }
      return fetchLendingForAddress(
        address,
        networkId,
        configs,
        cache,
        platformId,
        getProxyInfo(address, proxy)
      );
    });
    const elements = (await Promise.all(promises)).flat(1);
    return elements;
  };

  return {
    id: `${platformId}-${networkId}-lending`,
    networkId,
    executor,
  };
}
