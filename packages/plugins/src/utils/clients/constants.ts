import {
  EvmNetworkIdType,
  NetworkIdType,
  RpcEndpoint,
} from '@sonarwatch/portfolio-core';
import {
  Chain,
  avalanche,
  mainnet,
  polygon,
  bsc,
  arbitrum,
  optimism,
  base,
  sonic,
  plasma,
} from 'viem/chains';
import process from 'node:process';
import urlToRpcEndpoint from './urlToRpcEndpoint';
import { everclear, fraxtal, hyperevm, plume } from './customViemChains';

export const viemChainsByNetworkId: Record<EvmNetworkIdType, Chain> = {
  ethereum: mainnet,
  avalanche,
  polygon,
  bnb: bsc,
  fraxtal,
  arbitrum,
  optimism,
  base,
  hyperevm,
  everclear,
  plume,
  sonic,
  plasma,
};

export function getUrlEndpoints(): Record<NetworkIdType, string> {
  return {
    sei: process.env['PORTFOLIO_SEI_RPC'] || 'https://sei-rpc.polkachu.com/',
    bitcoin:
      process.env['PORTFOLIO_BITCOIN_RPC'] || 'https://blockstream.info/api/',
    bnb: process.env['PORTFOLIO_BNB_RPC'] || 'https://binance.llamarpc.com',
    solana:
      process.env['PORTFOLIO_SOLANA_RPC'] ||
      'https://api.mainnet-beta.solana.com',
    ethereum:
      process.env['PORTFOLIO_ETHEREUM_RPC'] || 'https://eth.llamarpc.com',
    avalanche:
      process.env['PORTFOLIO_AVALANCHE_RPC'] ||
      'https://api.avax.network/ext/bc/C/rpc',
    polygon: process.env['PORTFOLIO_POLYGON_RPC'] || 'https://1rpc.io/matic',
    aptos:
      process.env['PORTFOLIO_APTOS_RPC'] ||
      'https://api.mainnet.aptoslabs.com/v1',
    sui: process.env['PORTFOLIO_SUI_RPC'] || 'https://sui-rpc.publicnode.com',
    fraxtal: process.env['PORTFOLIO_FRAXTAL_RPC'] || 'https://rpc.frax.com',
    arbitrum:
      process.env['PORTFOLIO_ARBITRUM_RPC'] || 'https://arbitrum.llamarpc.com',
    base: process.env['PORTFOLIO_BASE_RPC'] || 'https://base.llamarpc.com',
    optimism:
      process.env['PORTFOLIO_OPTIMISM_RPC'] || 'https://optimism.llamarpc.com',
    hyperevm:
      process.env['PORTFOLIO_HYPEREVM_RPC'] ||
      'https://rpc.hyperliquid.xyz/evm',
    everclear:
      process.env['PORTFOLIO_EVERCLEAR_RPC'] ||
      'https://rpc.everclear.raas.gelato.cloud',
    starknet:
      process.env['PORTFOLIO_STARKNET_RPC'] ||
      'https://starknet-mainnet.public.blastapi.io',
    plume: process.env['PORTFOLIO_PLUME_RPC'] || 'https://rpc.plume.org',
    sonic: process.env['PORTFOLIO_SONIC_RPC'] || 'https://rpc.soniclabs.com',
    plasma: process.env['PORTFOLIO_PLASMA_RPC'] || 'https://rpc.plasma.network',
  };
}

export function getUrlEndpoint(networkId: NetworkIdType): string {
  return getUrlEndpoints()[networkId];
}

export function getRpcEndpoints(): Record<NetworkIdType, RpcEndpoint> {
  const urlEndpoints = getUrlEndpoints();
  return Object.fromEntries(
    Object.entries(urlEndpoints).map(([key, value]) => [
      key,
      urlToRpcEndpoint(value),
    ])
  ) as Record<NetworkIdType, RpcEndpoint>;
}

export function getRpcEndpoint(networkId: NetworkIdType): RpcEndpoint {
  return getRpcEndpoints()[networkId];
}
