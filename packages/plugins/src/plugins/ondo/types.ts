import { Address } from 'viem';

export type Config = {
  ousgToken: Address;
  rousgToken: Address;
  usdyToken: Address;
  rusdyToken: Address;
  usdyManager: Address;
  usdcAddress: Address;
};

export type DepositsByAddress = Record<Address, string>;
