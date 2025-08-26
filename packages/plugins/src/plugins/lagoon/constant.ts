import { NetworkId, NetworkIdType } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

export const PLATFORM_ID = 'lagoon';

export const VAULT_POSITIONS_CACHE_KEY = `${PLATFORM_ID}-vault`;

export const IGNORED_VAULTS_BY_NETWORK_ID: Partial<
  Record<NetworkIdType, Address[]>
> = {
  [NetworkId.base]: ['0xDc3c7b473FB67739074e3D5483a9E381d3337aC5'],
};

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
