import { getAddress } from 'viem';
import { NetworkId } from '@sonarwatch/portfolio-core';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import {
  GEARBOX_MERKLE_TREE_PREFIX,
  GEAR_TOKEN_ADDRESS,
  PLATFORM_ID,
  REWARDS_AIRDROP_DISTRIBUTER_ADDRESS,
} from './constants';
import { Cache } from '../../Cache';
import { zeroBigInt } from '../../utils/misc/constants';
import { rewardsAirdropDistributorAbi } from './abis';
import { getEvmClient } from '../../utils/clients';
import { MerkleTree } from './types';

const NETWORK_ID = NetworkId.ethereum;
const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const merkleTree = await cache.getItem<MerkleTree>(
    GEARBOX_MERKLE_TREE_PREFIX,
    {
      networkId: NETWORK_ID,
      prefix: GEARBOX_MERKLE_TREE_PREFIX,
    }
  );
  if (!merkleTree) return [];

  const ownerAddress = getAddress(owner);
  const client = getEvmClient(NETWORK_ID);

  const entry = merkleTree.claims[ownerAddress];
  if (!entry || BigInt(entry.amount) === zeroBigInt) {
    return [];
  }

  const userTotalRewards = BigInt(entry.amount);
  const userClaimedRewards = await client.readContract({
    address: REWARDS_AIRDROP_DISTRIBUTER_ADDRESS,
    abi: rewardsAirdropDistributorAbi,
    functionName: 'claimed',
    args: [ownerAddress],
  });

  const userRewards = userTotalRewards - userClaimedRewards;

  const elementRegistry = new ElementRegistry(NETWORK_ID, PLATFORM_ID);
  const element = elementRegistry.addElementMultiple({
    label: 'Rewards',
  });
  element.addAsset({
    address: GEAR_TOKEN_ADDRESS,
    amount: userRewards.toString(),
  });

  return elementRegistry.getElements(cache);
};

export const rewardsFetcher: Fetcher = {
  id: `${PLATFORM_ID}-rewards`,
  networkId: NETWORK_ID,
  executor,
};
