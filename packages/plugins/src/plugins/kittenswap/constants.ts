import { NetworkId } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';
import { UniswapNetworkConfig } from '../uniswap/types';
import { v3PoolFactoryAbi } from './abis';
import { getPositionsData } from './helpers';

export const PLATFORM_ID = 'kittenswap';

export type KittenswapNetworkIdType = typeof NetworkId.hyperevm;

export const FACTORY_ADDRESS_V2: Address =
  '0xDa12F450580A4cc485C3b501BAB7b0B3cbc3B31B';

export const V3_CONFIG: UniswapNetworkConfig = {
  networkId: NetworkId.hyperevm,
  factory: '0x2E08F5Ff603E4343864B14599CAeDb19918BDCaF',
  positionManager: '0xB9201e89f94a01FF13AD4CAeCF43a2e232513754',
  getPoolsAbi: v3PoolFactoryAbi,
  getPositionsData,
};
