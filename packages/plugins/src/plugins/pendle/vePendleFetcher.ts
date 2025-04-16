import {
  NetworkId,
  networks,
  PortfolioElement,
} from '@sonarwatch/portfolio-core';
import { getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import {
  MERKLE_DISTRIBUTOR_CONTRACT_ADDRESS,
  MERKLE_ROOT_CACHE_KEY,
  PENDLE_TOKEN_ADDRESS,
  platformId,
  VE_PENDLE_CONTRACT_ADDRESS,
} from './constants';
import { getEvmClient } from '../../utils/clients';
import { merkleAbi, vePendleAbi } from './abi';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';

const NETWORK_ID = NetworkId.ethereum;

const executor: FetcherExecutor = async (
  owner: string,
  cache: Cache
): Promise<PortfolioElement[]> => {
  const ownerAddress = getAddress(owner);
  const client = getEvmClient(NETWORK_ID);

  const lastMerkleReward = await cache.getItem<string>(ownerAddress, {
    prefix: MERKLE_ROOT_CACHE_KEY,
    networkId: NETWORK_ID,
  });

  const [positionData, claimedData] = await client.multicall({
    contracts: [
      {
        address: VE_PENDLE_CONTRACT_ADDRESS,
        abi: vePendleAbi,
        functionName: 'positionData',
        args: [ownerAddress],
      },
      {
        address: MERKLE_DISTRIBUTOR_CONTRACT_ADDRESS,
        abi: merkleAbi,
        functionName: 'claimed',
        args: [ownerAddress],
      },
    ],
  });

  if (positionData.status === 'failure' && !lastMerkleReward) return [];

  const registry = new ElementRegistry(NETWORK_ID, platformId);

  const element = registry
    .addElementLiquidity({
      name: 'vePendle',
      label: 'Vesting',
    })
    .addLiquidity();

  if (positionData.status === 'success') {
    const [amount, expiry] = positionData.result;

    element.addAsset({
      address: PENDLE_TOKEN_ADDRESS,
      amount: amount.toString(),
      attributes: {
        lockedUntil: Number(expiry * 1000n), // convert to ms
      },
    });
  }

  if (lastMerkleReward && claimedData.status === 'success') {
    element.addRewardAsset({
      address: networks.ethereum.native.address,
      amount: (BigInt(lastMerkleReward) - claimedData.result).toString(),
    });
  }

  return registry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${platformId}-vePendle`,
  networkId: NETWORK_ID,
  executor,
};

export default fetcher;
