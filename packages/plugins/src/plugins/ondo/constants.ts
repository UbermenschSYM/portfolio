import { EvmNetworkIdType, NetworkId } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';
import { Config } from './types';

export const platformId = 'ondo';

export const CACHE_KEY_USDY_CONVERSION = 'ondo-usdy-conversion';
export const CACHE_KEY_OUSG_CONVERSION = 'ondo-ousg-conversion';
export const CACHE_KEY_USDY_SUBSCRIPTIONS = 'ondo-usdy-subscriptions';

// OUSG
const OUSG_ETHEREUM_TOKEN_ADDRESS: Address =
  '0x1B19C19393e2d034D8Ff31ff34c81252FcBbee92';
const ROUSG_ETHEREUM_TOKEN_ADDRESS: Address =
  '0x54043c656F0FAd0652D9Ae2603cDF347c5578d00';

// USDY
const USDY_ETHEREUM_TOKEN_ADDRESS: Address =
  '0x96F6eF951840721AdBF46Ac996b59E0235CB985C';
const RUSDY_ETHEREUM_TOKEN_ADDRESS: Address =
  '0xaf37c1167910ebC994e266949387d2c7C326b879';

const USDY_MANAGER_CONTRACT_ADDRESS: Address =
  '0x25A103A1D6AeC5967c1A4fe2039cdc514886b97e';

// USDC
const USDC_ETHEREUM_TOKEN_ADDRESS: Address =
  '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';

export const configsMap: Map<EvmNetworkIdType, Config> = new Map([
  [
    NetworkId.ethereum,
    {
      ousgToken: OUSG_ETHEREUM_TOKEN_ADDRESS,
      rousgToken: ROUSG_ETHEREUM_TOKEN_ADDRESS,
      usdyToken: USDY_ETHEREUM_TOKEN_ADDRESS,
      rusdyToken: RUSDY_ETHEREUM_TOKEN_ADDRESS,
      usdyManager: USDY_MANAGER_CONTRACT_ADDRESS,
      usdcAddress: USDC_ETHEREUM_TOKEN_ADDRESS,
    },
  ],
]);
