import { NetworkId, NetworkIdType } from '@sonarwatch/portfolio-core';

export const PLATFORM_ID = 'lagoon';

export const VAULT_POSITIONS_CACHE_KEY = `${PLATFORM_ID}-vault`;

export const SUBGRAPH_NETWORK_ID_MAP: Partial<Record<NetworkIdType, string>> = {
  [NetworkId.arbitrum]:
    'https://api.goldsky.com/api/public/project_cmbrqvox367cy01y96gi91bis/subgraphs/lagoon-arbitrum-vault/prod/gn',
  [NetworkId.avalanche]:
    'https://api.goldsky.com/api/public/project_cmbrqvox367cy01y96gi91bis/subgraphs/lagoon-avalanche-vault/prod/gn',
  [NetworkId.base]:
    'https://api.goldsky.com/api/public/project_cmbrqvox367cy01y96gi91bis/subgraphs/lagoon-base-vault/prod/gn',
  [NetworkId.ethereum]:
    'https://api.goldsky.com/api/public/project_cmbrqvox367cy01y96gi91bis/subgraphs/lagoon-mainnet-vault/prod/gn',
};
