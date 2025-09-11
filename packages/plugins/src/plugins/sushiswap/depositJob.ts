import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import {
  BENTOBOX_V1_ADDRESS,
  DEPOSIT_TOKENS_CACHE_KEY,
  PLATFORM_ID,
} from './constants';
import { depositAbi } from './abis';
import { getEvmClient } from '../../utils/clients';
import { TokenConversion } from './types';
import { getSushiswapTokens } from './helpers';
import { ethFactorBigInt } from '../../utils/evm/constants';
import { isSuccessful } from '../../utils/octav/isSuccessful';

/**
 * Job to cache the conversion rates for the Sushi tokens that are fetched from the sushiswap github repo
 * @param networkId - The network ID
 * @returns The job
 */
export const getDepositJob = (networkId: EvmNetworkIdType): Job => {
  const executor: JobExecutor = async (cache: Cache) => {
    const tokenAddresses = await getSushiswapTokens(networkId);
    if (!tokenAddresses.length) return;

    const client = getEvmClient(networkId);

    // Get conversion rates for each token
    const conversionResults = await client.multicall({
      contracts: tokenAddresses.map(
        (token) =>
          ({
            address: BENTOBOX_V1_ADDRESS,
            abi: depositAbi,
            functionName: 'toAmount',
            args: [token, ethFactorBigInt, false],
          } as const)
      ),
    });

    const tokenConversions: TokenConversion[] = [];
    conversionResults.forEach((result, index) => {
      if (!isSuccessful(result)) return;

      const resultTyped = result.result as bigint;
      tokenConversions.push({
        address: tokenAddresses[index],
        conversionRate: resultTyped.toString(),
      });
    });

    await cache.setItem(DEPOSIT_TOKENS_CACHE_KEY, tokenConversions, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-deposits`,
    executor,
    labels: ['normal'],
  };
};

export default getDepositJob;
