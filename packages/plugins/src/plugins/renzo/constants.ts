import { NetworkId } from '@sonarwatch/portfolio-core';
import { RenzoNetworkConfig } from './types';

export const platformId = 'renzo';

export const renzoNetworkConfigs: RenzoNetworkConfig[] = [
  {
    networkId: NetworkId.ethereum,
    stakedContracts: [
      {
        address: '0xBF5495eFe5Db9Ce00F80364C8B423567E58D2110',
        assetName: 'WETH',
        hasExchangeRate: false,
        token: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
      },
      {
        address: '0xD4fCDe9Bb1D746dD7E5463b01Dd819EE06Af25DB',
        assetName: 'EIGEN',
        hasExchangeRate: true,
        token: '0xEc53bF9167F50cdEB3aE105F56099AaAb9061F83',
      },
      {
        address: '0x77B1183E730275f6A8024Ce53d54bcC12B368f60',
        assetName: 'REZ',
        hasExchangeRate: true,
        token: '0x3B50805453023A91A8bf641E279401A0b23Fa6f9',
      },
    ],
    activeStakeContract: {
      address: '0x1736011D3E075351b319DbC1dA28Dac68ea830A6',
      assetName: 'REZ',
      token: '0x3B50805453023A91A8bf641E279401A0b23Fa6f9',
    },
    depositContract: {
      address: '0x5EFC9D10e42Fb517456f4AC41Eb5E2eBe42C8918',
      assetName: 'ezETH',
    },
  },
];
