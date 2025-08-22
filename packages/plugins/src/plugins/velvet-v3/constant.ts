import { NetworkId, NetworkIdType } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

export const PLATFORM_ID = 'velvet-v3';

// cache keys
export const PORTFOLIO_POSITIONS_CACHE_KEY = `${PLATFORM_ID}-portfolio`;

export const portfolioRegistryAddress: Partial<
  Record<NetworkIdType, Address[]>
> = {
  [NetworkId.ethereum]: [
    '0x7c530c9ED5E734964453Ce62Ae9C4e31a247738B',
    '0xEADd9EEF6F21EaE3d0f1c6031F0F455522a081C2',
  ],
};
