import { EvmNetworkIdType, NetworkId } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';

export const PLATFORM_ID = 'curve';
export const POOLS_CACHE_PREFIX = `${PLATFORM_ID}-pools`;
export const GAUGES_CACHE_PREFIX = `${PLATFORM_ID}-gauges`;
export const POOLS_BY_ADDRESS_PREFIX = `${PLATFORM_ID}-pools-by-address`;
export const GAUGES_ADDRESSES_CACHE_PREFIX = `${PLATFORM_ID}-gauges-addresses`;
export const YIELD_CONVERSION_CACHE_PREFIX = `${PLATFORM_ID}-yield-conversion`;

export const API_BASE_URL = 'https://api.curve.fi/api';

export const VOTING_ESCROW_ADDRESS =
  '0x5f3b5DfEb7B28CDbD7FAba78963EE202a494e2A2';
export const VESTING_ESCROW_ADDRESS =
  '0xd2D43555134dC575BF7279F4bA18809645dB0F1D';

export enum CrvNetworkId {
  ethereum = 'ethereum',
  fraxtal = 'fraxtal',
}

export const CRV_ADDRESS = '0xD533a949740bb3306d119CC777fa900bA034cd52';
export const CRV_DECIMALS = 18;
export const CRV_NETWORK_IDS = Object.values(CrvNetworkId);

export const CRV_NETWORK_ID_BY_SW_NETWORK_ID: Record<
  CrvNetworkId,
  EvmNetworkIdType
> = {
  [CrvNetworkId.ethereum]: NetworkId.ethereum,
  [CrvNetworkId.fraxtal]: NetworkId.fraxtal,
};

export const NETWORK_ID_TO_CRV_TOKEN_ADDRESS: Record<CrvNetworkId, Address> = {
  [NetworkId.ethereum]: '0xD533a949740bb3306d119CC777fa900bA034cd52',
  [NetworkId.fraxtal]: '0x331B9182088e2A7d6D3Fe4742AbA1fB231aEcc56',
};

export const CURVE_3CRV_FEE_DISTRIBUTOR_ADDRESS: Address =
  '0xA464e6DCda8AC41e03616F95f4BC98a13b8922Dc';
export const CURVE_3CRV_ADDRESS: Address =
  '0x6c3F90f043a72FA612cbac8115EE7e52BDe6E490';
export const CRV_USD_ADDRESS: Address =
  '0xf939E0A03FB07F59A73314E73794Be0E57ac1b4E';
export const CRV_USD_FEE_DISTRIBUTOR_ADDRESS: Address =
  '0xD16d5eC345Dd86Fb63C6a9C43c517210F1027914';

export const VESTING_ADDRESS: Address =
  '0x575CCD8e2D300e2377B43478339E364000318E2c';

export const SCRV_USD_ADDRESS: Address =
  '0x0655977FEb2f289A4aB78af67BAB0d17aAb84367';

/**
 * Primary purpose is for recovery from Curve/Vyper hack at the end of July 2023
 * These are used for the Deposit positions
 * @dev Doesn't seem to be a factory, they must be hard coded
 * @see https://github.com/curvefi/vest-split
 */
export const VESTING_SPLITTER_CONTRACTS: Address[] = [
  '0x8CB5416edBce99AA1cAf3e16b594F97272E7b500',
  '0x94Fd231FBAe3d66c0E1317350D708AC189c9A5cb',
  '0x2fc945d48A4d61eC988F8CAbfFbe6F1EfE07137f',
  '0x3D7b8d296f7D8E37ce57E556DEa3dd6CB01B2F03',
  '0x0c9da84ef2c698EBc2b17Fb59c63FAA18e367b10',
  '0x3f4E97042206D50Ac2d4D0Db1B8af092239E2cCe',
  '0x72aa5fcccf0fbc5d7111ebEf5F460bBf899dacF5',
];

export const CURVE_TOKEN_PRICES_API_URL = `https://api.curve.fi/v1/getTokens/all`;
