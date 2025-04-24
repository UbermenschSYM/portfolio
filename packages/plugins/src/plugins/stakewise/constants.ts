import { NetworkId } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

export const PLATFORM_ID = 'stakewise';

export const STAKEWISE_VAULTS_CACHE_PREFIX = 'stakewise-vaults';
export const STAKEWISE_LEVERAGE_POSITIONS_CACHE_PREFIX =
  'stakewise-leverage-positions';

export type StakewiseSupportedNetworkIds = typeof NetworkId.ethereum;

export const OS_TOKEN_ADDRESS: Address =
  '0xf1C9acDc66974dFB6dEcB12aA385b9cD01190E38';
export const SETH2_STAKING_CONTRACT_ADDRESS: Address =
  '0xFe2e637202056d30016725477c5da089Ab0A043A';
export const RETH2_TOKEN_ADDRESS: Address =
  '0x20BC832ca081b91433ff6c17f85701B6e92486c5';

export const STAKEWISE_SUBGRAPH_URL = `https://gateway.thegraph.com/api/${process.env['SUBGRAPH_API_KEY']}/subgraphs/id/GMCB5aHgU24tJRgaooZFBCrEaC14XxESuNSQsL5pZ7hu`;
