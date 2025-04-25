import { NetworkId } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

// Yes the id is wrong, it's acrossv2 but debank one is acrocc_v2
export const PLATFORM_ID = 'acrocc_v2';
export const PLATFORM = {
  id: PLATFORM_ID,
  name: 'AcrossV2',
};

export const networkId = NetworkId.ethereum;

export const cacheKey = {
  farming: 'acrocc-v2-farming',
  liquidityPools: 'acrocc-v2-liquidity-pools',
};

export const acrossHubPoolV2: Address =
  '0xc186fA914353c44b2E33eBE05f21846F1048bEda';

export const acceleratingDistributorAddress: Address =
  '0x9040e41eF5E8b281535a96D9a48aCb8cfaBD9a48';

export const acrossSubgraphUrl = `https://gateway.thegraph.com/api/${process.env['SUBGRAPH_API_KEY']}/subgraphs/id/34kdiaZVpPsStQdsh5xFhrZdsZvZYJGfhJ7SVGWY2Y8g`;
