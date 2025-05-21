import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { fetchPools, getV3PoolTokenPrices } from './helpers';
import { Cache } from '../../Cache';

export default function getUniV3PoolPrices(
  networkId: EvmNetworkIdType,
  platformId: string,
  graphEndpoint?: string
): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    if (!graphEndpoint) {
      throw new Error(
        `UniV3 pool-price job mis-configured – missing subgraph endpoint for ${platformId}/${networkId}`
      );
    }

    const pools = await fetchPools(graphEndpoint);

    if (pools.length === 0) {
      throw new Error('No univ3 pools found');
    }

    await getV3PoolTokenPrices(cache, networkId, platformId, pools);
  };

  return {
    executor,
    id: `${platformId}-${networkId}-pool-prices`,
    labels: ['normal'],
  };
}
