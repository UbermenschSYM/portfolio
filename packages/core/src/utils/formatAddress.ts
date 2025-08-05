import { getAddress } from '@ethersproject/address';
import { arrayify, hexlify, hexValue } from '@ethersproject/bytes';
import {
  assertBitcoinAddress,
  assertEvmAddress,
  assertMoveAddress,
  assertSeiAddress,
  assertSolanaAddress,
  assertStarknetAddress,
} from './validAddress';
import { NetworkIdType } from '../Network';
import { AddressSystem, AddressSystemType } from '../Address';
import { networks } from '../constants';
import { format32ByteHexAddress } from './format32ByteHexAddress';

export function formatBitcoinAddress(address: string) {
  assertBitcoinAddress(address);
  return address;
}

export function formatMoveAddress(address: string) {
  assertMoveAddress(address);
  return format32ByteHexAddress(address, true);
}

export function formatEvmAddress(address: string) {
  assertEvmAddress(address);
  return getAddress(address.toLowerCase());
}

export function formatSolanaAddress(address: string) {
  assertSolanaAddress(address);
  return address;
}

export function formatSeiAddress(address: string) {
  assertSeiAddress(address);
  return address.toLowerCase();
}

export function formatStarknetAddress(address: string) {
  assertStarknetAddress(address);
  return format32ByteHexAddress(address, false);
}

const formatters: Record<AddressSystemType, (address: string) => string> = {
  [AddressSystem.solana]: formatSolanaAddress,
  [AddressSystem.bitcoin]: formatBitcoinAddress,
  [AddressSystem.evm]: formatEvmAddress,
  [AddressSystem.move]: formatMoveAddress,
  [AddressSystem.sei]: formatSeiAddress,
  [AddressSystem.starknet]: formatStarknetAddress,
};

export function formatAddress(
  address: string,
  addressSystem: AddressSystemType
) {
  const formatter = formatters[addressSystem];
  return formatter(address);
}

export function formatAddressByNetworkId(
  address: string,
  networkId: NetworkIdType
) {
  const network = networks[networkId];
  if (!network) throw new Error(`NetworkId not supported: ${networkId}`);
  return formatAddress(address, network.addressSystem);
}
