import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Cache } from '../../../Cache';
import { Job, JobExecutor } from '../../../Job';
import { PLATFORM_ID, SILO_MARKETS_V2_KEY } from '../constants';
import { fetchSubgraphMarkets } from './helperV2';

export const getSiloJobV2 = (networkId: EvmNetworkIdType): Job => {
  const executor: JobExecutor = async (cache: Cache) => {
    const markets = await fetchSubgraphMarkets(networkId);

    await cache.setItem(SILO_MARKETS_V2_KEY, markets, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-v2-pools`,
    executor,
    labels: ['normal'],
  };
};
