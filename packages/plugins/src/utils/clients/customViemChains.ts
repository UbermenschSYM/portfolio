import { defineChain } from 'viem';

export const fraxtal = defineChain({
  id: 252,
  network: 'fraxtal',
  name: 'Fraxtal',
  nativeCurrency: { name: 'Frax Ether', symbol: 'frxETH', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://rpc.frax.com'],
    },
    public: {
      http: ['https://rpc.frax.com'],
    },
  },
  blockExplorers: {
    etherscan: {
      name: 'Fraxscan',
      url: 'https://fraxscan.com',
    },
    default: {
      name: 'Fraxscan',
      url: 'https://fraxscan.com',
    },
  },
  contracts: {
    multicall3: {
      address: '0xca11bde05977b3631167028862be2a173976ca11',
    },
  },
});

export const hyperevm = defineChain({
  id: 999,
  network: 'hyperevm',
  name: 'HyperEVM',
  nativeCurrency: { name: 'Hyperliquid', symbol: 'HYPE', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://rpc.hyperliquid.xyz/evm'],
    },
    public: {
      http: ['https://rpc.hyperliquid.xyz/evm'],
    },
  },
  blockExplorers: {
    etherscan: {
      name: 'Blockscout',
      url: 'https://hyperscan.gas.zip',
    },
    default: {
      name: 'Purrsec',
      url: 'https://purrsec.com',
    },
  },
  contracts: {
    multicall3: {
      // https://www.multicall3.com/deployments
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
    },
  },
});

export const everclear = defineChain({
  id: 25327,
  network: 'everclear',
  name: 'Everclear',
  nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://rpc.everclear.raas.gelato.cloud'],
    },
    public: {
      http: ['https://rpc.everclear.raas.gelato.cloud'],
    },
  },
  blockExplorers: {
    etherscan: {
      name: 'Blockscout',
      url: 'https://scan.everclear.org',
    },
    default: {
      name: 'Blockscout',
      url: 'https://scan.everclear.org',
    },
  },
});

export const plume = defineChain({
  id: 98866,
  network: 'plume',
  name: 'Plume',
  nativeCurrency: { name: 'Plume', symbol: 'PLUME', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://rpc.plume.org'],
    },
    public: {
      http: ['https://rpc.plume.org'],
    },
  },
  blockExplorers: {
    etherscan: {
      name: 'Blockscout',
      url: 'https://explorer.plume.org',
    },
    default: {
      name: 'Blockscout',
      url: 'https://explorer.plume.org',
    },
  },
  contracts: {
    multicall3: {
      // https://www.multicall3.com/deployments
      address: '0xcA11bde05977b3631167028862bE2a173976CA11',
    },
  },
});
