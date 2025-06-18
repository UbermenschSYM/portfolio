import { networks, UniTokenInfo } from '@sonarwatch/portfolio-core';
import { TokenData } from '../tokens/types';

export const platformId = 'everclear';

// There is no Token list or coingecko ecosystem for this chain.
// So we manually create them
export const everclearToken: TokenData = {
  address: '0x58b9cB810A68a7f3e1E4f8Cb45D1B9B3c79705E8',
  decimals: 18,
  platformId,
  coingeckoId: networks.everclear.geckoId,
} as const;

export const everclearMetadata: UniTokenInfo = {
  chainId: networks.everclear.chainId,
  address: everclearToken.address,
  name: 'Everclear',
  symbol: 'CLEAR',
  decimals: 18,
  logoURI:
    'https://assets.coingecko.com/coins/images/52496/standard/photo_2024-06-03_12-14-59_%281%29.png',
} as const;

export const STAKING_CONTRACT_ADDRESS =
  '0x1150F8902f051258A584897125269034f0246310';
