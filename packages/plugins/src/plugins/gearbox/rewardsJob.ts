import axios from 'axios';
import { NetworkId } from '@sonarwatch/portfolio-core';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import {
  GEARBOX_MERKLE_TREE_PREFIX,
  MERKLE_TREE_URL,
  PLATFORM_ID,
  REWARDS_AIRDROP_DISTRIBUTER_ADDRESS,
} from './constants';
import { MerkleTree } from './types';
import { getEvmClient } from '../../utils/clients';
import { rewardsAirdropDistributorAbi } from './abis';

/**
 * Gearbox merkle tree data: https://github.com/Gearbox-protocol/rewards
 * As of April 2025, the tree hasn’t been updated in over a year.
 * Since I can't find a reliable way to track updates, this job fetches the tree from a hardcoded URL (MERKLE_TREE_URL)
 * and compares it to the current merkle root on-chain. If they differ, it throws an error and alerts Sentry.
 * Given how rarely the root changes, this should be sufficient for now. We can revisit if needed.
 */
const NETWORK_ID = NetworkId.ethereum;
const executor: JobExecutor = async (cache: Cache) => {
  const client = getEvmClient(NETWORK_ID);

  const [{ data: merkleTree }, onChainMerkleRoot] = await Promise.all([
    axios.get<MerkleTree>(MERKLE_TREE_URL),
    client.readContract({
      address: REWARDS_AIRDROP_DISTRIBUTER_ADDRESS,
      abi: rewardsAirdropDistributorAbi,
      functionName: 'merkleRoot',
    }),
  ]);

  if (merkleTree.merkleRoot !== onChainMerkleRoot) {
    throw new Error(
      `Merkle tree is outdated, please update the MERKLE_TREE_URL. Root from url: ${merkleTree.merkleRoot}, on chain root ${onChainMerkleRoot}`
    );
  }

  await cache.setItem(GEARBOX_MERKLE_TREE_PREFIX, merkleTree, {
    prefix: GEARBOX_MERKLE_TREE_PREFIX,
    networkId: NETWORK_ID,
  });
};

export const rewardsJob: Job = {
  id: `${PLATFORM_ID}-merkle-tree`,
  executor,
  labels: ['normal'],
};
