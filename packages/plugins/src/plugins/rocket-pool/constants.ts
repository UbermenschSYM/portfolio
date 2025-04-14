import { NetworkId } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Address } from 'viem';

export const platformId = 'rocketpool';
export const networkId = NetworkId.ethereum;
export const minipoolManagerAddress =
  '0x6293B8abC1F36aFB22406Be5f96D893072A8cF3a';
export const nodeStakingAddress = '0x0d8D8f8541B12A0e1194B7CC4b6D954b90AB82ec';
export const rplAddress = '0xD33526068D116cE69F19A9ee46F0bd304F21A51f';
export const rplDecimals = 18;
export const rplFactor = new BigNumber(10 ** rplDecimals);

export const rocketPoolStakingAddresses: {
  address: Address;
  token: Address;
}[] = [
  {
    address: '0xae78736cd615f374d3085123a210448e74fc6393',
    token: '0xae78736cd615f374d3085123a210448e74fc6393', // rETH
  },
];
