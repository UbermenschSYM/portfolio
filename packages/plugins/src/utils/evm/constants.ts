import { ethereumNetwork } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Address } from 'viem';

export const ethFactor = new BigNumber(10 ** ethereumNetwork.native.decimals);
export const ethFactorBigInt = 10n ** 18n;
export const ethMantissa = new BigNumber(1).multipliedBy(10 ** 18);

export const blocksPerDayETH = 7200; // 12 sec per block
export const timestampPerYear = 31536000;
export const timestampPerDay = timestampPerYear / 365;

/**
 * @see https://eips.ethereum.org/EIPS/eip-7528
 * EIP-7528 standardizes the use of a placeholder address to
 * represent ETH in smart contracts, allowing ETH to be handled
 * like an ERC-20 token for consistency across token logic.
 */
export const eip7528EthAddress: Address =
  '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE';
export const rayBigInt = 10n ** 27n;

export const BITMAP_WORD_SIZE = 256;
