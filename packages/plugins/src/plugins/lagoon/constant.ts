import { NetworkId, NetworkIdType } from '@sonarwatch/portfolio-core';

export const ONE_ETHER_IN_WEI = 1e18;

export const PLATFORM_ID = 'lagoon';

export const VAULT_POSITIONS_CACHE_KEY = `${PLATFORM_ID}-vault`;

export const network = NetworkId.ethereum;

export const SUBGRAPH_NETWORK_ID_MAP: Partial<Record<NetworkIdType, string>> = {
  [NetworkId.ethereum]:
    'https://api.goldsky.com/api/public/project_cmbrqvox367cy01y96gi91bis/subgraphs/lagoon-mainnet-vault/prod/gn',
};
