import BigNumber from 'bignumber.js';

import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Address } from 'viem';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import { PLATFORM_ID, STAKED_POSITIONS_CACHE_KEY } from './constant';
import { getEvmClient } from '../../utils/clients';
import { StakedResolvAppTokens } from './types';
import { stakingAbi } from './abis';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import { ethFactorBigInt } from '../../utils/evm/constants';

export default function getStakedResolvJob(
  networkId: EvmNetworkIdType,
  stakedPositionAddress: Address
): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const [underlyingAsset, rewardToken] = await client.multicall({
      contracts: [
        {
          abi: stakingAbi,
          address: stakedPositionAddress,
          functionName: 'stakeToken',
        },
        {
          abi: stakingAbi,
          address: stakedPositionAddress,
          functionName: 'rewardTokens',
          args: [0n],
        },
      ],
    });

    if (!isSuccessful(underlyingAsset) || !isSuccessful(rewardToken))
      throw new Error('Failed to fetch staked position');

    const stakedPosition: StakedResolvAppTokens = {
      appTokenAddress: stakedPositionAddress,
      underlyingAsset: underlyingAsset.result,
      rewardToken: rewardToken.result,
    };

    await cache.setItem(STAKED_POSITIONS_CACHE_KEY, stakedPosition, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-staked-positions`,
    executor,
    labels: ['normal'],
  };
}
