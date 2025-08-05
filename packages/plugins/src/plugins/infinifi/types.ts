import BigNumber from "bignumber.js";
import { Address } from "viem";

export type InfinifiAppTokens = {
  appTokenAddress: Address;
  underlyingAsset: Address;
  conversionRate: BigNumber;
};