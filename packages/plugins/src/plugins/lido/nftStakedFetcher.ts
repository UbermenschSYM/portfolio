import { PortfolioElement, ethereumNetwork } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import {
  PLATFORM_ID,
  NFT_ADDRESS,
  LIDO_CSM_OPERATORS_KEY,
  NETWORK_ID,
} from './constants';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import tokenPriceToAssetToken from '../../utils/misc/tokenPriceToAssetToken';
import { ethFactor } from '../../utils/evm/constants';
import { nftStakedAbi } from './abis';

const executor: FetcherExecutor = async (
  owner: string,
  cache: Cache
): Promise<PortfolioElement[]> => {
  // Get operators mapping from CSM job
  const operatorsMapping = await cache.getItem<{ [address: string]: number }>(
    LIDO_CSM_OPERATORS_KEY,
    {
      prefix: PLATFORM_ID,
      networkId: NETWORK_ID,
    }
  );
  if (!operatorsMapping) return [];

  // Check if owner is a node operator
  const operatorId = operatorsMapping[owner];
  if (operatorId === undefined) return [];

  const client = getEvmClient(NETWORK_ID);

  // Get bond amount for the operator
  const bondResult = await client.readContract({
    address: NFT_ADDRESS,
    abi: nftStakedAbi,
    functionName: 'getBond',
    args: [BigInt(operatorId)],
  });

  if (!bondResult) return [];
  const amount = new BigNumber(bondResult.toString());
  if (amount.isZero()) return [];

  // Get ETH price for value calculation
  const ethTokenPrice = await cache.getTokenPrice(
    ethereumNetwork.native.address,
    NETWORK_ID
  );

  const asset = tokenPriceToAssetToken(
    ethereumNetwork.native.address,
    amount.div(ethFactor).toNumber(),
    NETWORK_ID,
    ethTokenPrice
  );

  if (!asset) return [];

  return [
    {
      type: 'multiple',
      label: 'Staked',
      networkId: NETWORK_ID,
      platformId: PLATFORM_ID,
      value: asset.value || 0,
      data: {
        assets: [asset],
      },
    },
  ];
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-nft-staked`,
  networkId: NETWORK_ID,
  executor,
};

export default fetcher;
