import axios from 'axios';
import { NetworkIdType } from '@sonarwatch/portfolio-core';

import { V2_SUBGRAPH_NETWORK_ID_MAP } from '../constants';
import { SiloMarketV2, SiloMarketResponseV2 } from '../types';

const subgraphQueryV2 = {
  query: `{
    silos {
      id
      asset1 {
        id
      }
      asset2 {
        id
      }
      market1 {
        id
        balance
      }
      market2 {
        id
        balance
      }
    }
  }`,
  variables: {},
};

/**
 * Fetches vault and reward addresses from Silo subgraphs v2
 * @returns An object containing unique vault addresses and reward vault addresses.
 */
export const fetchSubgraphMarkets = async (
  networkId: NetworkIdType
): Promise<SiloMarketV2[]> => {
  const subgraphUrls = V2_SUBGRAPH_NETWORK_ID_MAP.get(networkId) || [];

  const marketData = await Promise.all(
    subgraphUrls.map((url) => fetchMarketsData(url))
  );

  return marketData.flat();
};

async function fetchMarketsData(endpoint: string): Promise<SiloMarketV2[]> {
  const { data: response } = await axios.post<{
    data: SiloMarketResponseV2;
  }>(endpoint, subgraphQueryV2, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env['SUBGRAPH_API_KEY']}`,
    },
  });

  const markets = response.data.silos.filter(
    (silo) =>
      Number(silo.market1.balance) > 0 || Number(silo.market2.balance) > 0
  );

  return markets;
}
