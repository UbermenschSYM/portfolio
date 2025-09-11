import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import {
  BENTOBOX_V1_ADDRESS,
  DEPOSIT_TOKENS_CACHE_KEY,
  PLATFORM_ID,
} from './constants';
import { depositAbi } from './abis';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { TokenConversion } from './types';
import { zeroBigInt } from '../../utils/misc/constants';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { isSuccessful } from '../../utils/octav/isSuccessful';

/**
 * Fetcher using (a special two input) balanceOf on all tokens with the userAddress and converts with cached rate.
 * @param networkId - The network ID
 * @returns The fetcher
 */
function getDepositFetcher(networkId: EvmNetworkIdType): Fetcher {
  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const tokenConversions = await cache.getItem<TokenConversion[]>(
      DEPOSIT_TOKENS_CACHE_KEY,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );

    if (!tokenConversions?.length) return [];

    const client = getEvmClient(networkId);

    // NOTE : not the same as the EVM balanceOf function (takes in two arguments)
    const balanceResults = await client.multicall({
      contracts: tokenConversions.map((tc) => ({
        address: BENTOBOX_V1_ADDRESS,
        abi: depositAbi,
        functionName: 'balanceOf',
        args: [tc.address, owner as Address],
      })),
    });

    const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
    const element = elementRegistry.addElementMultiple({
      label: 'Deposit',
    });

    // Process results and convert amounts
    balanceResults.forEach((result, index) => {
      if (isSuccessful(result) && result.result) {
        const share = result.result;
        if (!share || share === zeroBigInt) return;
        const { address, conversionRate } = tokenConversions[index];
        const amount = (share * BigInt(conversionRate)) / ethFactorBigInt;

        element.addAsset({
          address,
          amount: amount.toString(),
        });
      }
    });

    return elementRegistry.getElements(cache);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-deposits`,
    networkId,
    executor,
  };
}

export default getDepositFetcher;
