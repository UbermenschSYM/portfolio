import { NetworkId } from '@sonarwatch/portfolio-core';
import { AnkrNetworkConfig } from './types';
export const platformId = 'ankr';

export const ankrNetworkConfigs: AnkrNetworkConfig[] = [
  {
    networkId: NetworkId.ethereum,
    v2StakedContracts: [
      {
        address: '0xe95A203B1a91a908F9B9CE46459d101078c2c3cb',
        token: '0xE95A203B1a91a908F9B9CE46459d101078c2c3cb',
        tokenName: 'ETH',
      },
      {
        address: '0x26dcFBfa8bc267b250432c01c982EaF81cc5480C',
        token: '0x7D1afa7B718Fb893dB30A3abc0CFC608AaCFEBb0',
        tokenName: 'MATIC',
      },
    ],
    ethStakedContract: {
      address: '0x84dB6Ee82B7Cf3B47E8f19270AbDE5718B936670',
      token: '0xE95A203B1a91a908F9B9CE46459d101078c2c3cb',
      tokenName: 'ETH',
    },
    ankrStakedContract: {
      address: '0xAB15b0bDDc012092CB23F53953149A7f8C1F9E7F',
      tokenName: 'ANKR',
      token: '0x8290333cEF9E6D528dD5618fB97A76f268f3EDd4',
      validator: '0x0A9bCF1526D39E0Cb189215D0380d0B0fC85b645',
    },
  },
];
