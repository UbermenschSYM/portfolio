import {
  NetworkId,
  PortfolioElementLiquidity,
  PortfolioElementType,
  getUsdValueSum,
} from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { vestingEscrowAbi } from './abis';
import tokenPriceToAssetToken from '../../utils/misc/tokenPriceToAssetToken';
import { zeroBigInt } from '../../utils/misc/constants';
import {
  CRV_ADDRESS,
  CRV_DECIMALS,
  PLATFORM_ID,
  VESTING_ESCROW_ADDRESS,
} from './constants';

/**
 *
 * This fetcher was created by the sonarwatch team but it does not seem to work correctly.
 * Lets keep it around incase we figure out what it is used for in the future.
 * I have replaced this with curve/vestingFetcher.ts instead, which uses different contracts
 */
const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const client = getEvmClient(NetworkId.ethereum);

  const multicallResponse = await client.multicall({
    contracts: [
      {
        abi: vestingEscrowAbi,
        address: VESTING_ESCROW_ADDRESS,
        functionName: 'lockedOf',
        args: [owner as `0x${string}`],
      },
      {
        abi: vestingEscrowAbi,
        address: VESTING_ESCROW_ADDRESS,
        functionName: 'balanceOf',
        args: [owner as `0x${string}`],
      },
    ],
  });
  const lockedOfAmount =
    multicallResponse[0].status === 'success'
      ? multicallResponse[0].result
      : zeroBigInt;
  const balanceOfAmount =
    multicallResponse[1].status === 'success'
      ? multicallResponse[1].result
      : zeroBigInt;

  if (
    lockedOfAmount === zeroBigInt &&
    (!balanceOfAmount || balanceOfAmount === zeroBigInt)
  )
    return [];

  const crvTokenPrice = await cache.getTokenPrice(
    CRV_ADDRESS,
    NetworkId.ethereum
  );
  const lockedAmount = new BigNumber(lockedOfAmount.toString())
    .div(10 ** CRV_DECIMALS)
    .toNumber();

  let balanceAmount = 0;
  if (balanceOfAmount)
    balanceAmount = new BigNumber(balanceOfAmount.toString())
      .div(10 ** CRV_DECIMALS)
      .toNumber();

  const lockedAsset = tokenPriceToAssetToken(
    CRV_ADDRESS,
    lockedAmount,
    NetworkId.ethereum,
    crvTokenPrice
  );
  const balanceAsset = tokenPriceToAssetToken(
    CRV_ADDRESS,
    balanceAmount,
    NetworkId.ethereum,
    crvTokenPrice
  );

  const value = getUsdValueSum([lockedAsset.value, balanceAsset.value]);
  const element: PortfolioElementLiquidity = {
    networkId: NetworkId.ethereum,
    label: 'Vesting',
    name: 'Vesting Escrow',
    platformId: PLATFORM_ID,
    type: PortfolioElementType.liquidity,
    value,
    data: {
      liquidities: [
        {
          assets: [balanceAsset],
          assetsValue: balanceAsset.value,
          rewardAssets: [lockedAsset],
          rewardAssetsValue: lockedAsset.value,
          value,
          yields: [],
        },
      ],
    },
  };

  return [element];
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-vesting-escrow`,
  networkId: NetworkId.ethereum,
  executor,
};

export default fetcher;
