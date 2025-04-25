import { EvmNetworkIdType, TokenPriceSource } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Job, JobExecutor } from '../../Job';
import { PLATFORM_ID } from './constants';
import { Cache } from '../../Cache';
import { getTokenPrices } from './helpers';
import { getEvmClient } from '../../utils/clients';
import { decimalsErc20ABI } from '../../utils/evm/erc20Abi';

export function getPoolTokenPricesJob(
  networkId: EvmNetworkIdType,
  chainId: number
): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const tokenPrices = await getTokenPrices(chainId);
    const timestamp = Date.now();

    const decimalsRes = await client.multicall({
      contracts: Object.keys(tokenPrices).map((address) => ({
        abi: decimalsErc20ABI,
        address: getAddress(address),
        functionName: 'decimals',
      })),
    });

    const sources: TokenPriceSource[] = Object.entries(tokenPrices)
      .map(([address, price], index) => {
        const decimals = decimalsRes[index].result;
        if (decimals === undefined) return undefined;
        return {
          id: `${PLATFORM_ID}-${address}`,
          address,
          networkId,
          platformId: PLATFORM_ID,
          price,
          timestamp,
          weight: 0.01,
          decimals,
        };
      })
      .filter((source) => source !== undefined) as TokenPriceSource[];

    await cache.setTokenPriceSources(sources);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-token-prices`,
    executor,
    labels: ['normal'],
  };
}
