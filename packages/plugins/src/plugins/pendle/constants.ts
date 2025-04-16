import { Address } from 'viem';

export const platformId = 'pendle2';

export const BASE_API_URL = 'https://api-v2.pendle.finance/core/v1';
export const MERKLE_TREE_GITHUB_REPO_URL =
  'https://api.github.com/repos/pendle-finance/pendle-core-v2-public/contents/deployments/merkle-distribution';

export const MARKETS_CACHE_KEY = 'pendle_markets';
export const YT_UNDERLYING_PREFIX = 'pendle_yt_underlying';
export const REWARD_ASSETS_PREFIX = 'pendle_reward_assets';
export const MERKLE_ROOT_CACHE_KEY = 'pendle_merkle_root';

export const VE_PENDLE_CONTRACT_ADDRESS: Address =
  '0x4f30A9D41B80ecC5B94306AB4364951AE3170210';
export const PENDLE_TOKEN_ADDRESS: Address =
  '0x808507121B80c02388fAd14726482e061B8da827';
export const MERKLE_DISTRIBUTOR_CONTRACT_ADDRESS: Address =
  '0x8C237520a8E14D658170A633D96F8e80764433b9';
