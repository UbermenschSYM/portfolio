import { NetworkId } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';
import BigNumber from 'bignumber.js';

export const PLATFORM_ID = 'metronome';
export const METRONOME_MARKETS_KEY = 'metronome-markets';
export const MARKET_ADDRESS: Address =
  '0x3364f53cb866762aef66deef2a6b1a17c1f17f46';

export const METRONOME_NETWORK_ID = NetworkId.ethereum;

export const DEFAULT_DECIMALS = 18;
export const PRICE_PER_SHARE_DIVISOR = new BigNumber(10).pow(DEFAULT_DECIMALS);

export const METRONOME_STAKED_CONTRACT: Address =
  '0xA28D70795a61Dc925D4c220762A4344803876bb8';

export const METRONOME_STAKED_TOKEN: Address =
  '0x2Ebd53d035150f328bd754D6DC66B99B0eDB89aa';

export const METRONOME_REWARDS_CONTRACT: Address =
  '0x33f081A0f0240d0ed7e45C36848c01D7Ad8038E9';
