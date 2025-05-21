import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import { getV3Pools } from './helpers';
import { getV3PoolTokenPrices } from '../uniswap/helpers';
import { UniswapNetworkConfig } from '../uniswap/types';

export default function getV3PoolPrices(
  platformId: string,
  config: UniswapNetworkConfig
): Job {
  const { networkId, factory } = config;
  const executor: JobExecutor = async (cache: Cache) => {
    const pools = await getV3Pools(networkId, factory);

    if (pools.length === 0) {
      throw new Error('No V3 pools found');
    }

    await getV3PoolTokenPrices(cache, networkId, platformId, pools);
  };

  return {
    executor,
    id: `${platformId}-${networkId}-pool-prices`,
    labels: ['normal'],
  };
}
