import {
  NetworkId,
  PortfolioElementLiquidity,
  PortfolioElementType,
} from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { votingEscrowAbi } from './abis';
import tokenPriceToAssetToken from '../../utils/misc/tokenPriceToAssetToken';
import { zeroBigInt } from '../../utils/misc/constants';
import {
  CRV_ADDRESS,
  CRV_DECIMALS,
  PLATFORM_ID,
  VOTING_ESCROW_ADDRESS,
} from './constants';

const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const client = getEvmClient(NetworkId.ethereum);

  const lockedResponse = await client.readContract({
    abi: votingEscrowAbi,
    address: VOTING_ESCROW_ADDRESS,
    functionName: 'locked',
    args: [owner as `0x${string}`],
  });
  if (lockedResponse[0] === zeroBigInt) return [];

  const crvTokenPrice = await cache.getTokenPrice(
    CRV_ADDRESS,
    NetworkId.ethereum
  );
  const amount = new BigNumber(lockedResponse[0].toString())
    .div(10 ** CRV_DECIMALS)
    .toNumber();
  const asset = tokenPriceToAssetToken(
    CRV_ADDRESS,
    amount,
    NetworkId.ethereum,
    crvTokenPrice,
    undefined,
    {
      lockedUntil: Number(lockedResponse[1]) * 1000,
    }
  );
  const element: PortfolioElementLiquidity = {
    networkId: NetworkId.ethereum,
    label: 'Vesting',
    name: 'Voting Escrow',
    platformId: PLATFORM_ID,
    type: PortfolioElementType.liquidity,
    value: asset.value,
    data: {
      liquidities: [
        {
          assets: [asset],
          assetsValue: asset.value,
          rewardAssets: [],
          rewardAssetsValue: 0,
          value: asset.value,
          yields: [],
        },
      ],
    },
  };

  return [element];
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-voting-escrow`,
  networkId: NetworkId.ethereum,
  executor,
};

export default fetcher;
