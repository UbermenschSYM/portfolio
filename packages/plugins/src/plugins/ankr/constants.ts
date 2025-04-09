import { NetworkId } from '@sonarwatch/portfolio-core';
import { AnkrNetworkConfig } from './types';
export const platformId = 'ankr';

export const ankrNetworkConfigs: AnkrNetworkConfig[] = [
  {
    networkId: NetworkId.ethereum,
    ethV2StakedContracts: [
      {
        address: '0xe95a203b1a91a908f9b9ce46459d101078c2c3cb',
        token: '0xE95A203B1a91a908F9B9CE46459d101078c2c3cb',
        tokenName: 'ETH',
      },
      {
        address: '0x26dcfbfa8bc267b250432c01c982eaf81cc5480c',
        token: '0x7d1afa7b718fb893db30a3abc0cfc608aacfebb0',
        tokenName: 'MATIC',
      },
    ],
    ethStakedContracts: {
      address: '0x84db6eE82b7Cf3b47E8F19270abdE5718B936670',
      token: '0xE95A203B1a91a908F9B9CE46459d101078c2c3cb',
      tokenName: 'ETH',
    },
    ankrStakedContract: {
      address: '0xab15b0bddc012092cb23f53953149a7f8c1f9e7f',
      tokenName: 'ANKR',
      token: '0x8290333ceF9e6D528dD5618Fb97a76f268f3EDD4',
      validator: '0x0a9bCF1526D39e0CB189215d0380D0b0Fc85B645',
    },
  },
];
