import { NetworkId } from '@sonarwatch/portfolio-core';
import { Address, parseUnits } from 'viem';

export const PLATFORM_ID = 'gearbox';
export type GearboxNetworkIdType = typeof NetworkId.ethereum;

export const CONTRACTS_REGISTER_ADDRESS: Address =
  '0xA50d4E7D8946a7c90652339CDBd262c375d54D99';
export const GEAR_STAKING_V3_ADDRESS: Address =
  '0x2fcbD02d5B1D52FC78d4c02890D7f4f47a459c33';
export const REWARDS_AIRDROP_DISTRIBUTER_ADDRESS: Address =
  '0xA7Df60785e556d65292A2c9A077bb3A8fBF048BC';
export const GEAR_TOKEN_ADDRESS: Address =
  '0xBa3335588D9403515223F109EdC4eB7269a9Ab5D';

export const GEARBOX_V1_POOLS_PREFIX = `${PLATFORM_ID}_v1_pools`;
export const GEARBOX_V3_POOLS_PREFIX = `${PLATFORM_ID}_v3_pools`;
export const GEARBOX_MERKLE_TREE_PREFIX = `${PLATFORM_ID}_merkle_tree`;
export const GEARBOX_CREDIT_DATA_PREFIX = `${PLATFORM_ID}_credit_data`;
export const GEARBOX_FARMING_POOLS_PREFIX = `${PLATFORM_ID}_farming_pools`;

// Could not find a factory for the farming pools, so I am hardcoding them
export const FARMING_POOLS: Address[] = [
  '0x9ef444a6d7F4A5adcd68FD5329aA5240C90E14d2',
  '0x0418fEB7d0B25C411EB77cD654305d29FcbFf685',
  '0x16adAb68bDEcE3089D4f1626Bb5AEDD0d02471aD',
  '0xC853E4DA38d9Bd1d01675355b8c8f3BBC1451973',
  '0xA8cE662E45E825DAF178DA2c8d5Fae97696A788A',
  '0xE2037090f896A858E3168B978668F22026AC52e7',
  '0xfBCA378AeA93EADD6882299A3d74D8641Cc0C4BC',
  '0x580e39ADb33E106fFc2712cBD57B9cE954dcfE75',
  '0x7aB44F17EE21A3D6Bb2aeb1c6cA8B875041608C4',
];

export const MERKLE_TREE_URL =
  'https://raw.githubusercontent.com/Gearbox-protocol/rewards/refs/heads/master/merkle/mainnet_15a1c21cf6a871fa89324378306ebca47c321ac2c23bd7e1349984ea8df56d43.json';

export const CONVERT_TO_ASSETS_PRECISION = parseUnits('1', 18); // use 1e18 for base unit
