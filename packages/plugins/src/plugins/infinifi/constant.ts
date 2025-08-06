import { NetworkId } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

export const ONE_ETHER_IN_WEI = 1e18;
export const PLATFORM_ID = 'infinifixyz';
export const network = NetworkId.ethereum;

// cache keys
export const STAKED_POSITIONS_CACHE_KEY = `${PLATFORM_ID}-staked`;
export const LOCKED_POSITIONS_CACHE_KEY = `${PLATFORM_ID}-locked`;

export const lockerControllerAddress =
  '0x1D95cc100D6Cd9c7BBdBd7cb328d99B3D6037ff7';
export const stakedPositionAddresses: Address[] = [
  '0xdBDC1Ef57537E34680B898E1fEbD3D68c7389bCb',
];
