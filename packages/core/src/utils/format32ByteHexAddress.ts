import { arrayify, hexlify, hexValue } from '@ethersproject/bytes';

export function format32ByteHexAddress(
  address: string,
  isMoveAddress: boolean
): string {
  let fAddress = address.toLowerCase();
  if (!fAddress.startsWith('0x')) {
    fAddress = `0x${fAddress}`;
  }

  if (isMoveAddress && hexValue(fAddress) === '0x1') return '0x1';

  // Ensure the address has an even length (excluding the '0x' prefix)
  if (fAddress.length % 2 !== 0) {
    fAddress = `0x0${fAddress.slice(2)}`;
  }

  // Convert the address to a byte array
  let addressBytes = arrayify(fAddress);
  // If the byte length is less than 32 bytes, pad the beginning with zeros
  if (addressBytes.length < 32) {
    const padding = new Uint8Array(32 - addressBytes.length);
    addressBytes = new Uint8Array([...padding, ...addressBytes]);
  }
  fAddress = hexlify(addressBytes);
  return fAddress;
}
