import { NetworkId } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { everclearMetadata, everclearToken, platformId } from './constants';
import { Cache } from '../../Cache';
import { getCoingeckoSources } from '../tokens/helpers';
import { tokenListInfoPrefix } from '../tokens/constants';

const executor: JobExecutor = async (cache: Cache) => {
  const priceSources = await getCoingeckoSources(NetworkId.everclear, [
    everclearToken,
  ]);
  await cache.setTokenPriceSources(priceSources);
  await cache.setItem(everclearToken.address, everclearMetadata, {
    prefix: tokenListInfoPrefix,
    networkId: NetworkId.everclear,
  });
};

const job: Job = {
  id: `${platformId}-tokens`,
  executor,
  labels: ['normal'],
};
export default job;
