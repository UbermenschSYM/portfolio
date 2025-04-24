import { Address } from 'viem';

export const PLATFORM_ID = 'sushiswap';

// export const theGraphV3 = 'https://api.thegraph.com/subgraphs/name/sushi-v3/v3-ethereum';
export const ethereumTheGraphV2 = `https://gateway.thegraph.com/api/${process.env['SUBGRAPH_API_KEY']}/subgraphs/id/A4JrrMwrEXsYNAiYw7rWwbHhQZdj6YZg1uVy5wa6g821`;
// export const avalancheTheGraphV2 ='https://api.thegraph.com/subgraphs/name/sushiswap/avalanche-exchange';
// export const polygonTheGraphV2 = 'https://api.thegraph.com/subgraphs/name/sushiswap/matic-exchange';
// export const bnbTheGraphV2 ='https://api.thegraph.com/subgraphs/name/sushiswap/bsc-exchange';

// MasterChef V1 doesn't have rewarders
export const MASTERCHEF_V1: Address =
  '0xc2EdaD668740f1aA35E4D8f227fB8E17dcA888Cd';
// MasterChef V2 has rewarders
export const MASTERCHEF_V2: Address =
  '0xEF0881eC094552b2e128Cf945EF17a6752B4Ec5d';

// For farming pools
export const FARMING_POOLS_KEY = 'farming-pools';
export const ETHEREUM_CHAIN_ID = 1;
export const SUSHISWAP_TOKEN_PRICE_LIST_URL = 'https://api.sushi.com/price/v1/';
export const DEFAULT_DECIMALS = 18;

export const SUSHI_TOKEN: Address =
  '0x6B3595068778DD592e39A122f4f5a5cF09C90fE2';

export const X_SUSHI_TOKEN: Address =
  '0x8798249c2E607446EfB7Ad49eC89dD1865Ff4272';

// For deposit tokens
export const SUSHISWAP_TOKEN_LIST_URL =
  'https://raw.githubusercontent.com/sushiswap/list/master/lists/token-lists/default-token-list/tokens/';
export const DEPOSIT_TOKENS_CACHE_KEY = 'sushiswap-deposit-tokens';
export const BENTOBOX_V1_ADDRESS: Address =
  '0xF5BCE5077908a1b7370B9ae04AdC565EBd643966';
