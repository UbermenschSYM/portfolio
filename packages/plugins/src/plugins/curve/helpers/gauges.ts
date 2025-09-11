import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Address, getAddress, zeroAddress } from 'viem';
import { getEvmClient } from '../../../utils/clients';
import { liquidityGaugeAbi } from '../abis';
import { NETWORK_ID_TO_CRV_TOKEN_ADDRESS } from '../constants';
import { isSuccessful } from '../../../utils/octav/isSuccessful';

export async function getOwnerCRVRewards(
  networkId: EvmNetworkIdType,
  owner: string,
  gaugeAddress: string
): Promise<{
  address: string;
  balance: BigNumber;
}> {
  const client = getEvmClient(networkId);

  const crvRewards = await client.readContract({
    address: getAddress(gaugeAddress),
    abi: liquidityGaugeAbi,
    functionName: 'claimable_tokens',
    args: [getAddress(owner)],
  });

  return {
    address:
      NETWORK_ID_TO_CRV_TOKEN_ADDRESS[
        networkId as keyof typeof NETWORK_ID_TO_CRV_TOKEN_ADDRESS
      ],
    balance: new BigNumber((crvRewards as bigint).toString()),
  };
}

export async function getOwnerGaugeRewards(
  networkId: EvmNetworkIdType,
  owner: string,
  gaugeAddress: string
): Promise<{ address: string; balance: BigNumber }[]> {
  const MAX_REWARDS = 8; // This is hard coded in the contract
  const client = getEvmClient(networkId);

  let numRewardsTokens: number | null = null;
  try {
    numRewardsTokens = Number(
      await client.readContract({
        address: getAddress(gaugeAddress),
        abi: liquidityGaugeAbi,
        functionName: 'reward_count',
      })
    );
  } catch (error) {
    /* 
      Some of the curve gauges don't have a reward_count() function, so we fall back to a max rewards scan.
      max rewards is hardcoded as 8 in the contract
    */
  }

  const totalToFetch = numRewardsTokens ?? MAX_REWARDS;
  const rewardTokenCalls = Array.from(
    { length: totalToFetch },
    (_, index) =>
      ({
        address: getAddress(gaugeAddress),
        abi: liquidityGaugeAbi,
        functionName: 'reward_tokens',
        args: [index],
      } as const)
  );

  const results = await client.multicall({
    contracts: rewardTokenCalls,
  });

  const rewardTokenAddresses = results
    .filter(isSuccessful)
    .filter((result) => result.result.toString() !== zeroAddress)
    .map((result) => result.result as Address);

  const rewardTokenBalanceCalls = rewardTokenAddresses.map(
    (rewardTokenAddress) => ({
      address: getAddress(gaugeAddress),
      abi: liquidityGaugeAbi,
      functionName: 'claimable_reward',
      args: [owner, rewardTokenAddress],
    })
  );

  const gaugeRewardsByTokenAddressRes = (await client.multicall({
    contracts: rewardTokenBalanceCalls,
  })) as { result: bigint }[];

  const gaugeRewardsByTokenAddress = gaugeRewardsByTokenAddressRes.map(
    (result, index) => ({
      address: rewardTokenBalanceCalls[index].args[1],
      balance: new BigNumber(result.result.toString()),
    })
  );

  return gaugeRewardsByTokenAddress;
}
