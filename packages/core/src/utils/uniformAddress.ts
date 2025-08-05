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

export function uniformBitcoinAddress(address: string) {
  assertBitcoinAddress(address);
  return address;
}

export function uniformMoveAddress(address: string) {
  assertMoveAddress(address);
  return format32ByteHexAddress(address, true);
}

export function uniformEvmAddress(address: string) {
  assertEvmAddress(address);
  return getAddress(address.toLowerCase());
}

export function uniformSolanaAddress(address: string) {
  assertSolanaAddress(address);
  return address;
}

export function uniformSeiAddress(address: string) {
  assertSeiAddress(address);
  return address.toLowerCase();
}

export function uniformStarknetAddress(address: string) {
  assertStarknetAddress(address);
  return format32ByteHexAddress(address, false);
}

const uniformers: Record<AddressSystemType, (address: string) => string> = {
  [AddressSystem.solana]: uniformSolanaAddress,
  [AddressSystem.bitcoin]: uniformBitcoinAddress,
  [AddressSystem.evm]: uniformEvmAddress,
  [AddressSystem.move]: uniformMoveAddress,
  [AddressSystem.sei]: uniformSeiAddress,
  [AddressSystem.starknet]: uniformStarknetAddress,
};

export function uniformAddress(
  address: string,
  addressSystem: AddressSystemType
) {
  const uniformer = uniformers[addressSystem];
  return uniformer(address);
}

export function uniformAddressByNetworkId(
  address: string,
  networkId: NetworkIdType
) {
  const network = networks[networkId];
  if (!network) throw new Error(`NetworkId not supported: ${networkId}`);
  return uniformAddress(address, network.addressSystem);
}
