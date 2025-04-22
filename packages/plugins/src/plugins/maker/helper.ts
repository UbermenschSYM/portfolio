import { Address, PublicClient } from 'viem';
import { EvmNetworkIdType, LogManager, zeroAddressEvm } from '@sonarwatch/portfolio-core';
import { proxyRegAbi } from './abis';
import { proxyRegAddress } from './constants';
import { getEvmClient } from '../../utils/clients';

/**
 * Fetches the proxy address for a given user address.
 * @param userAddress - The address of the user.
 * @returns The proxy address associated with the user.
 */
export const getProxyAddress = async (
  userAddress: Address,
  networkId: EvmNetworkIdType
): Promise<Address | undefined> => {
  const client: PublicClient = getEvmClient(networkId);
  try {
    const proxyAddress = await client.readContract({
      address: proxyRegAddress,
      abi: proxyRegAbi,
      functionName: 'proxies',
      args: [userAddress],
    });

    if (proxyAddress === zeroAddressEvm) {
      return undefined; // No proxy found for this user address.
    }

    return proxyAddress;
  } catch (error) {
    LogManager.getLogger().error(
      {
        fn: 'maker::helper::getProxyAddress',
        userAddress,
        networkId,
        error,
      },
      `Error fetching from proxy address: ${error}`
    );
    return undefined;
  }
};
