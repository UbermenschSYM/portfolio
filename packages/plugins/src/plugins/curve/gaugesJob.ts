import { NetworkIdType } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { getAllGaugesData } from './helpers';
import {
  GAUGES_ADDRESSES_CACHE_PREFIX,
  GAUGES_CACHE_PREFIX,
  PLATFORM_ID,
} from './constants';

const executor: JobExecutor = async (cache: Cache) => {
  const allGauges = await getAllGaugesData();

  for (const [networkId, gauges] of Object.entries(allGauges)) {
    for (let i = 0; i < gauges.length; i++) {
      const gauge = gauges[i];
      await cache.setItem(gauge.gauge, gauge, {
        networkId: networkId as NetworkIdType,
        prefix: GAUGES_CACHE_PREFIX,
      });
    }
    const gaugeAddresses = gauges.map((g) => g.gauge);
    await cache.setItem(GAUGES_ADDRESSES_CACHE_PREFIX, gaugeAddresses, {
      prefix: GAUGES_ADDRESSES_CACHE_PREFIX,
      networkId: networkId as NetworkIdType,
    });
  }
};
const job: Job = {
  id: `${PLATFORM_ID}-gauges`,
  executor,
  labels: ['normal'],
};
export default job;
