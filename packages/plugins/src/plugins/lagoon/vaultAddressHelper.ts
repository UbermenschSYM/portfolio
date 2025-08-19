import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { SUBGRAPH_NETWORK_ID_MAP } from './constant';
import axios from 'axios';
import { InitializedVaultsResponse } from './types';
import { Address } from 'viem';

const query = {
  query: `{
        initializeds(first: 1000) {
          vault
        }
      }`,
  variables: {},
};

export async function getVaultAddresses(
  networkId: EvmNetworkIdType
): Promise<Address[]> {
  const subgraphUrl = SUBGRAPH_NETWORK_ID_MAP[networkId];
  if (!subgraphUrl) throw new Error(`No subgraph URL found for ${networkId}`);

  try {
    const { data: response } = await axios.post<{
      data: InitializedVaultsResponse;
    }>(subgraphUrl, query, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 15_000,
    });
    const items = response?.data?.initializeds;
    if (!Array.isArray(items)) {
      throw new Error(
        'Unexpected subgraph response shape (initializeds missing)'
      );
    }
    return items.map((v) => v.vault);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(
      `[Lagoon] Failed to fetch vault addresses for ${networkId}: ${msg}`
    );
  }
}
