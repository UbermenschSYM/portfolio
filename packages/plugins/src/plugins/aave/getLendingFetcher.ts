import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { fetchLendingForAddress, getProxyInfo } from './helpers';
import { Fetcher } from '../../Fetcher';
import { getDSA } from '../../utils/evm/getDSA';
import { fetchLendingForAddressV3 } from './helpersV3';
import { LendingConfig } from './types';
import { getProxyAddress } from '../maker/helper';
import { getSummerFiVaults } from '../summerfi/helper';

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
    const addresses = [ownerAddress];

    // This protocol uses proxies for lending
    const [instadappAccounts, makerProxyAddress, userVaultMap] =
      await Promise.all([
        instadappDSA.getAccounts(ownerAddress),
        getProxyAddress(ownerAddress, networkId),
        getSummerFiVaults(cache),
      ]);

    const instadappAddresses = instadappAccounts.map((acc) =>
      getAddress(acc.address)
    );
    addresses.push(...instadappAddresses);
    if (makerProxyAddress) addresses.push(makerProxyAddress);
    const userVaults = userVaultMap?.[ownerAddress];
    if (userVaults?.length) {
      addresses.push(...userVaults);
    }

    const promises = addresses.map((address) => {
      if (version === 3) {
        return fetchLendingForAddressV3(
          address,
          networkId,
          configs,
          cache,
          platformId,
          getProxyInfo(
            address,
            ownerAddress,
            userVaults,
            instadappAddresses,
            makerProxyAddress
          )
        );
      }
      return fetchLendingForAddress(
        address,
        networkId,
        configs,
        cache,
        platformId,
        getProxyInfo(
          address,
          ownerAddress,
          userVaults,
          instadappAddresses,
          makerProxyAddress
        )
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
