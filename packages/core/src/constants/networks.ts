import { AddressSystem, AddressSystemType } from '../Address';
import { Network, NetworkId, NetworkIdType } from '../Network';
import {
  aptosNativeAddress,
  arbitrumNativeWrappedAddress,
  arbitrumNativeAddress,
  avalancheNativeAddress,
  avalancheNativeWrappedAddress,
  baseNativeAddress,
  baseNativeWrappedAddress,
  bitcoinNativeAddress,
  bnbNativeAddress,
  bnbNativeWrappedAddress,
  ethereumNativeAddress,
  ethereumNativeWrappedAddress,
  everclearNativeAddress,
  fraxtalNativeAddress,
  fraxtalNativeWrappedAddress,
  hyperevmNativeAddress,
  hyperevmNativeWrappedAddress,
  optimismNativeAddress,
  optimismNativeWrappedAddress,
  polygonNativeAddress,
  polygonNativeWrappedAddress,
  seiNativeAddress,
  solanaNativeAddress,
  solanaNativeDecimals,
  starknetNativeAddress,
  suiNativeAddress,
  suiNativeDecimals,
  plumeNativeAddress,
  plumeNativeWrappedAddress,
  sonicNativeAddress,
  sonicNativeWrappedAddress,
  plasmaNativeAddress,
  plasmaNativeWrappedAddress,
} from './addresses';

export const bitcoinNetwork: Network = {
  id: NetworkId.bitcoin,
  name: 'Bitcoin',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/bitcoin.webp',
  addressSystem: AddressSystem.bitcoin,
  chainId: 1,
  native: {
    address: bitcoinNativeAddress,
    decimals: 8,
    coingeckoId: 'bitcoin',
  },
  nativeWrapped: null,
  isLive: true,
  geckoId: 'bitcoin',
  llamaId: 'Bitcoin',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.bitcoin.tokenlist.json',
};
export const ethereumNetwork: Network = {
  id: NetworkId.ethereum,
  name: 'Ethereum',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/ethereum.webp',
  addressSystem: AddressSystem.evm,
  chainId: 1,
  native: {
    address: ethereumNativeAddress,
    decimals: 18,
    coingeckoId: 'ethereum',
  },
  nativeWrapped: {
    address: ethereumNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'weth',
  },
  isLive: true,
  geckoId: 'ethereum',
  llamaId: 'Ethereum',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.ethereum.tokenlist.json',
};
export const avalancheNetwork: Network = {
  id: NetworkId.avalanche,
  name: 'Avalanche',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/avalanche.webp',
  addressSystem: AddressSystem.evm,
  chainId: 43114,
  native: {
    address: avalancheNativeAddress,
    decimals: 18,
    coingeckoId: 'avalanche-2',
  },
  nativeWrapped: {
    address: avalancheNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'wrapped-avax',
  },
  isLive: true,
  geckoId: 'avalanche',
  llamaId: 'Avalanche',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.avalanche.tokenlist.json',
};
export const polygonNetwork: Network = {
  id: NetworkId.polygon,
  name: 'Polygon',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/polygon.webp',
  addressSystem: AddressSystem.evm,
  chainId: 137,
  native: {
    address: polygonNativeAddress,
    decimals: 18,
    coingeckoId: 'matic-network',
  },
  nativeWrapped: {
    address: polygonNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'wmatic',
  },
  isLive: true,
  geckoId: 'polygon-pos',
  llamaId: 'Polygon',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.polygon.tokenlist.json',
};
export const solanaNetwork: Network = {
  id: NetworkId.solana,
  name: 'Solana',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/solana.webp',
  addressSystem: AddressSystem.solana,
  chainId: 101,
  native: {
    address: solanaNativeAddress,
    decimals: solanaNativeDecimals,
    coingeckoId: 'solana',
  },
  nativeWrapped: null,
  isLive: true,
  geckoId: 'solana',
  llamaId: 'Solana',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.solana.tokenlist.json',
};
export const aptosNetwork: Network = {
  id: NetworkId.aptos,
  name: 'Aptos',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/aptos.webp',
  addressSystem: AddressSystem.move,
  chainId: 1,
  native: {
    address: aptosNativeAddress,
    decimals: 8,
    coingeckoId: 'aptos',
  },
  nativeWrapped: null,
  isLive: true,
  geckoId: 'aptos',
  llamaId: 'Aptos',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.aptos.tokenlist.json',
};
export const suiNetwork: Network = {
  id: NetworkId.sui,
  name: 'Sui',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/sui.webp',
  addressSystem: AddressSystem.move,
  chainId: 1,
  native: {
    address: suiNativeAddress,
    decimals: suiNativeDecimals,
    coingeckoId: 'sui',
  },
  nativeWrapped: null,
  isLive: true,
  geckoId: 'sui',
  llamaId: 'Sui',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.sui.tokenlist.json',
};

export const seiNetwork: Network = {
  id: NetworkId.sei,
  name: 'Sei',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/sei.webp',
  addressSystem: AddressSystem.sei,
  chainId: 1,
  native: {
    address: seiNativeAddress,
    decimals: 6,
    coingeckoId: 'sei',
  },
  nativeWrapped: null,
  isLive: true,
  geckoId: 'sei',
  llamaId: 'Sei',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.sei.tokenlist.json',
};

export const bnbNetwork: Network = {
  id: NetworkId.bnb,
  name: 'BNB Chain',
  image:
    'https://sonarwatch.github.io/portfolio/assets/images/networks/bnb.webp',
  addressSystem: AddressSystem.evm,
  chainId: 56,
  native: {
    address: bnbNativeAddress,
    decimals: 18,
    coingeckoId: 'binancecoin',
  },
  nativeWrapped: {
    address: bnbNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'wbnb',
  },
  isLive: true,
  geckoId: 'binance-smart-chain',
  llamaId: 'BSC',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.bnb.tokenlist.json',
};

export const fraxtalNetwork: Network = {
  id: NetworkId.fraxtal,
  name: 'Fraxtal',
  image: 'https://images.octav.fi/chains/fraxtal_icon.svg',
  addressSystem: AddressSystem.evm,
  chainId: 252,
  native: {
    address: fraxtalNativeAddress,
    decimals: 18,
    coingeckoId: 'frax-ether',
  },
  nativeWrapped: {
    address: fraxtalNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'wrapped-frxeth',
  },
  isLive: true,
  geckoId: 'fraxtal-ecosystem',
  llamaId: 'Fraxtal',
  // TODO: change this to octavs token list once available
  tokenListUrl:
    'https://gist.githubusercontent.com/jtardioli/f0b857cbebf6d7f1be20eae612b9aa00/raw/52b8f369b6fc055f1c91c4dbde7c8e3306155f6e/sonarwatch.fraxtal.tokenlist.json',
};

export const baseNetwork: Network = {
  id: NetworkId.base,
  name: 'Base',
  image: 'https://images.octav.fi/chains/base_icon.svg',
  addressSystem: AddressSystem.evm,
  chainId: 8453,
  native: {
    address: baseNativeAddress,
    decimals: 18,
    coingeckoId: 'ethereum',
  },
  nativeWrapped: {
    address: baseNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'weth',
  },
  isLive: true,
  geckoId: 'base',
  llamaId: 'Base',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.base.tokenlist.json',
};

export const arbitrumNetwork: Network = {
  id: NetworkId.arbitrum,
  name: 'Arbitrum',
  image: 'https://images.octav.fi/chains/arbitrum_icon.svg',
  addressSystem: AddressSystem.evm,
  chainId: 42161,
  native: {
    address: arbitrumNativeAddress,
    decimals: 18,
    coingeckoId: 'ethereum',
  },
  nativeWrapped: {
    address: arbitrumNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'weth',
  },
  isLive: true,
  geckoId: 'arbitrum',
  llamaId: 'Arbitrum',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.arbitrum.tokenlist.json',
};

export const optimismNetwork: Network = {
  id: NetworkId.optimism,
  name: 'Optimism',
  image: 'https://images.octav.fi/chains/optimism_icon.svg',
  addressSystem: AddressSystem.evm,
  chainId: 10,
  native: {
    address: optimismNativeAddress,
    decimals: 18,
    coingeckoId: 'ethereum',
  },
  nativeWrapped: {
    address: optimismNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'weth',
  },
  isLive: true,
  geckoId: 'optimism',
  llamaId: 'Optimism',
  tokenListUrl: '',
};

export const plasmaNetwork: Network = {
  id: NetworkId.plasma,
  name: 'Plasma',
  image: 'https://images.octav.fi/chains/plasma_icon.png',
  addressSystem: AddressSystem.evm,
  chainId: 9745,
  native: {
    address: plasmaNativeAddress,
    decimals: 18,
    coingeckoId: 'plasma',
  },
  nativeWrapped: {
    address: plasmaNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'wrapped-xpl',
  },
  isLive: true,
  geckoId: 'plasma',
  llamaId: 'Plasma',
  tokenListUrl: '', // todo
};

export const plumeNetwork: Network = {
  id: NetworkId.plume,
  name: 'Plume',
  image: 'https://images.octav.fi/chains/plume_icon.svg',
  addressSystem: AddressSystem.evm,
  chainId: 98866,
  native: {
    address: plumeNativeAddress,
    decimals: 18,
    coingeckoId: 'plume',
  },
  nativeWrapped: {
    address: plumeNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'plume',
  },
  isLive: true,
  geckoId: 'plume',
  llamaId: 'Plume Mainnet',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.plume.tokenlist.json',
};

export const hyperevmNetwork: Network = {
  id: NetworkId.hyperevm,
  name: 'HyperEVM',
  image: 'https://images.octav.fi/chains/hyperliquid_icon.png',
  addressSystem: AddressSystem.evm,
  chainId: 999,
  native: {
    address: hyperevmNativeAddress,
    decimals: 18,
    coingeckoId: 'hyperliquid',
  },
  nativeWrapped: {
    address: hyperevmNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'wrapped-hype',
  },
  isLive: true,
  geckoId: 'hyperevm-ecosystem',
  llamaId: 'Hyperliquid L1',
  tokenListUrl:
    'https://raw.githubusercontent.com/HyperSwapX/hyperswap-token-list/main/tokens.json',
};

export const everclearNetwork: Network = {
  id: NetworkId.everclear,
  name: 'Everclear',
  image: 'https://images.octav.fi/chains/everclear_icon.png',
  addressSystem: AddressSystem.evm,
  chainId: 25327,
  native: {
    address: everclearNativeAddress,
    decimals: 18,
    coingeckoId: 'ethereum',
  },
  nativeWrapped: null,
  isLive: true,
  geckoId: 'everclear',
  llamaId: 'everclear',
  tokenListUrl: '',
};

export const starknetNetwork: Network = {
  id: NetworkId.starknet,
  name: 'Starknet',
  image:
    'https://assets.coingecko.com/coins/images/26433/standard/starknet.png',
  addressSystem: AddressSystem.starknet,
  chainId: 234485, // trimmed from 23448594291968336 to represent integer,
  native: {
    address: starknetNativeAddress,
    decimals: 18,
    coingeckoId: 'starknet',
  },
  nativeWrapped: null,
  isLive: true,
  geckoId: 'starknet-ecosystem',
  llamaId: 'starknet',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.starknet.tokenlist.json',
};

export const sonicNetwork: Network = {
  id: NetworkId.sonic,
  name: 'Sonic',
  image: 'https://images.octav.fi/chains/sonic_icon.png',
  addressSystem: AddressSystem.evm,
  chainId: 146,
  native: {
    address: sonicNativeAddress,
    decimals: 18,
    coingeckoId: 'sonic-3',
  },
  nativeWrapped: {
    address: sonicNativeWrappedAddress,
    decimals: 18,
    coingeckoId: 'wrapped-sonic',
  },
  isLive: true,
  geckoId: 'sonic-ecosystem',
  llamaId: 'sonic',
  tokenListUrl:
    'https://github.com/Octav-Labs/sw-token-lists/releases/latest/download/sonarwatch.sonic.tokenlist.json',
};

export const networks: Record<NetworkIdType, Network> = {
  [NetworkId.aptos]: aptosNetwork,
  [NetworkId.arbitrum]: arbitrumNetwork,
  [NetworkId.avalanche]: avalancheNetwork,
  [NetworkId.base]: baseNetwork,
  [NetworkId.bitcoin]: bitcoinNetwork,
  [NetworkId.bnb]: bnbNetwork,
  [NetworkId.ethereum]: ethereumNetwork,
  [NetworkId.everclear]: everclearNetwork,
  [NetworkId.fraxtal]: fraxtalNetwork,
  [NetworkId.hyperevm]: hyperevmNetwork,
  [NetworkId.optimism]: optimismNetwork,
  [NetworkId.plasma]: plasmaNetwork,
  [NetworkId.plume]: plumeNetwork,
  [NetworkId.polygon]: polygonNetwork,
  [NetworkId.sei]: seiNetwork,
  [NetworkId.solana]: solanaNetwork,
  [NetworkId.sonic]: sonicNetwork,
  [NetworkId.starknet]: starknetNetwork,
  [NetworkId.sui]: suiNetwork,
};

export const networksAsArray = Object.values(networks);

export const networksByAddressSystem: Record<AddressSystemType, Network[]> =
  (() => {
    const res: Record<AddressSystemType, Network[]> = {
      bitcoin: [],
      solana: [],
      sei: [],
      evm: [],
      move: [],
      starknet: [],
    };
    for (const network of networksAsArray) {
      res[network.addressSystem].push(network);
    }
    return res;
  })();

export const evmNetworks: Network[] = Object.values(networks).filter(
  (n) => n.addressSystem === AddressSystem.evm
);
