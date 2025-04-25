import {
  EvmNetworkIdType,
  networks,
  PortfolioElementLabel,
  TokenPriceSource,
  UniTokenInfo,
} from '@sonarwatch/portfolio-core';
import axios from 'axios';
import { Address, ContractFunctionConfig, getAddress } from 'viem';
import {
  BASE_API_URL,
  MERKLE_TREE_GITHUB_REPO_URL,
  platformId,
} from './constants';
import {
  ApiResponse,
  BaseAssetType,
  GithubContent,
  MerkleTreeJSON,
  PendleAsset,
  PendleResult,
} from './types';
import { getEvmClient } from '../../utils/clients';
import { lpAbi, syAbi, ytAbi } from './abi';
import { zeroBigInt } from '../../utils/misc/constants';
import getSourceWeight from '../../utils/misc/getSourceWeight';

export async function getMarkets(
  networkId: EvmNetworkIdType
): Promise<PendleResult[]> {
  const limit = 100;
  let skip = 0;
  let total = 0;
  const allResults: PendleResult[] = [];

  do {
    const { data } = await axios.get<ApiResponse>(
      `${BASE_API_URL}/${networks[networkId].chainId}/markets`,
      { params: { limit, skip } }
    );

    if (total === 0 && data.total) total = data.total;

    if (!data.results || data.results.length === 0) break;

    allResults.push(...data.results);
    skip += data.results.length;
  } while (skip < total);

  return allResults;
}

export function formatPendleAssetsToPriceSources(
  assets: PendleAsset[],
  networkId: EvmNetworkIdType,
  tvl: number
): TokenPriceSource[] {
  const timestamp = Date.now();
  return assets.map((asset) => ({
    id: asset.id,
    weight: getSourceWeight(tvl),
    address: getAddress(asset.address),
    networkId,
    platformId,
    decimals: asset.decimals,
    price: asset.price.usd,
    elementName: asset.name,
    timestamp,
  }));
}

export function buildTokenMetaDataItems(
  tokens: PendleAsset[],
  networkId: EvmNetworkIdType
): UniTokenInfo[] {
  return tokens.map((token) => ({
    chainId: networks[networkId].chainId,
    address: getAddress(token.address),
    decimals: token.decimals,
    name: token.simpleName || token.name,
    symbol: token.symbol,
    logoURI: token.simpleIcon,
    extensions: {},
  }));
}

export function mapAssetTypeToLabel(
  assetType: BaseAssetType
): PortfolioElementLabel {
  if (assetType === 'PT' || assetType === 'YT') return 'Deposit';
  if (assetType === 'SY') return 'Staked';
  if (assetType === 'PENDLE_LP') return 'LiquidityPool';

  throw new Error(`Unsupported asset type: ${assetType}`);
}

function generateYTContractConfig(
  ownerAddress: Address,
  contractAddress: Address
): ContractFunctionConfig<typeof ytAbi> {
  return {
    abi: ytAbi,
    address: contractAddress,
    functionName: 'redeemDueInterestAndRewards',
    args: [ownerAddress, true, true],
  };
}

function generateSYContractConfig(
  ownerAddress: Address,
  contractAddress: Address
): ContractFunctionConfig<typeof syAbi> {
  return {
    abi: syAbi,
    address: contractAddress,
    functionName: 'claimRewards',
    args: [ownerAddress],
  };
}

function generateLPContractConfig(
  ownerAddress: Address,
  contractAddress: Address
): ContractFunctionConfig<typeof lpAbi> {
  return {
    abi: lpAbi,
    address: contractAddress,
    functionName: 'redeemRewards',
    args: [ownerAddress],
  };
}

export async function getRewards(
  owner: Address,
  assets: PendleAsset[],
  networkId: EvmNetworkIdType
) {
  const client = getEvmClient(networkId);

  const rewardsResponse = await client.multicall({
    contracts: assets.map<
      ContractFunctionConfig<typeof lpAbi | typeof syAbi | typeof ytAbi>
    >((asset) => {
      if (asset.baseType === 'YT')
        return generateYTContractConfig(owner, getAddress(asset.address));
      if (asset.baseType === 'SY')
        return generateSYContractConfig(owner, getAddress(asset.address));
      if (asset.baseType === 'PENDLE_LP')
        return generateLPContractConfig(owner, getAddress(asset.address));
      throw new Error(`Unsupported asset type: ${asset.baseType}`);
    }),
  });

  const rewardAssetMap = new Map<Address, bigint[]>();
  const ytInterestMap = new Map<Address, bigint>();

  rewardsResponse.forEach((response, index) => {
    if (response.status === 'failure') return;
    const asset = assets[index];
    const assetAddress = getAddress(asset.address);

    let rewards: bigint[];

    if (asset.baseType === 'YT') {
      // YT tokens are [bigint, bigint[]] while the others are bigint[]
      const [interest, ytRewards] = response.result as [bigint, bigint[]];
      if (interest !== zeroBigInt) ytInterestMap.set(assetAddress, interest);
      rewards = ytRewards;
    } else {
      rewards = response.result as bigint[];
    }

    if (rewards.every((res) => res === zeroBigInt)) return;

    rewardAssetMap.set(assetAddress, rewards);
  });

  return { rewardAssetMap, ytInterestMap };
}

export async function fetchLatestJson() {
  const { data: files } = await axios.get<GithubContent[]>(
    MERKLE_TREE_GITHUB_REPO_URL
  );

  // Only match filenames exactly like '2025-02-27.json'
  const latestFile = files
    .filter(({ name }) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name))
    .sort((a, b) => b.name.localeCompare(a.name))[0];

  if (!latestFile || !latestFile.download_url) {
    throw new Error('No matching files found on MerkleTree Repository.');
  }

  const { data: json } = await axios.get<MerkleTreeJSON>(
    latestFile.download_url
  );
  return json;
}
