import { NetworkId } from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { fetchLatestJson } from './helpers';
import { merkleAbi } from './abi';
import {
  MERKLE_DISTRIBUTOR_CONTRACT_ADDRESS,
  MERKLE_ROOT_CACHE_KEY,
  platformId,
} from './constants';
import { ONE_DAY_IN_MS } from '../../utils/octav/time';

const PLATFORM_ID = platformId;
const NETWORK_ID = NetworkId.ethereum;

const executor: JobExecutor = async (cache: Cache) => {
  const client = getEvmClient(NETWORK_ID);

  const cachedLastMerkleRoot = await cache.getItem<string>(
    MERKLE_ROOT_CACHE_KEY,
    {
      prefix: PLATFORM_ID,
      networkId: NETWORK_ID,
    }
  );

  const latestMerkleRoot = await client.readContract({
    abi: merkleAbi,
    functionName: 'merkleRoot',
    address: MERKLE_DISTRIBUTOR_CONTRACT_ADDRESS,
  });

  if (cachedLastMerkleRoot?.toLowerCase() === latestMerkleRoot.toLowerCase())
    return;

  const latestJson = await fetchLatestJson();
  if (!latestJson) return;

  await cache.setItem(MERKLE_ROOT_CACHE_KEY, latestJson.merkleRoot, {
    prefix: PLATFORM_ID,
    networkId: NETWORK_ID,
    ttl: ONE_DAY_IN_MS * 60, // rewards are updated once a month, so we set it for 2 months
  });

  await cache.setItems<string>(
    Object.entries(latestJson.usersLeafData).map(([address, data]) => ({
      key: getAddress(address),
      value: data.amount,
    })),
    {
      prefix: MERKLE_ROOT_CACHE_KEY,
      networkId: NETWORK_ID,
      ttl: ONE_DAY_IN_MS * 60, // rewards are updated once a month, so we set it for 2 months
    }
  );
};

const job: Job = {
  id: `${PLATFORM_ID}-merkle-distribution`,
  executor,
  labels: ['normal'],
};

export default job;
