import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import {
  AnkrANKRStakedContractConfig,
  AnkrStakedContractConfig,
} from './types';
import { getBalances } from '../../utils/evm/getBalances';
import { zeroBigInt } from '../../utils/misc/constants';
import { Address } from 'viem';
import { getEvmClient } from '../../utils/clients';
import {
  claimableAETHRewardOfAbi,
  getStakingRewardsAbi,
  getValidatorDelegationAbi,
} from './abi';
import { MulticallIO } from '../../utils/octav/types/multicallIO';

type ValidatorDelegationIO = MulticallIO<
  typeof getValidatorDelegationAbi,
  'getValidatorDelegation'
>;
type StakingRewardsIO = MulticallIO<
  typeof getStakingRewardsAbi,
  'getStakingRewards'
>;

export async function fetchV2StakedBalances(
  stakedContracts: AnkrStakedContractConfig[],
  owner: Address,
  networkId: EvmNetworkIdType
): Promise<
  {
    contract: AnkrStakedContractConfig;
    balance: bigint | null;
  }[]
> {
  const contractAddresses = stakedContracts.map((contract) => contract.address);
  const balances = await getBalances(owner, contractAddresses, networkId);
  return stakedContracts
    .map((contract, index) => ({ contract, balance: balances[index] }))
    .filter((item) => item.balance && item.balance !== zeroBigInt);
}

export async function fetchAnkrStakedBalance(
  ankrStakedContract: AnkrANKRStakedContractConfig,
  owner: Address,
  networkId: EvmNetworkIdType
): Promise<[ValidatorDelegationIO['output'], StakingRewardsIO['output']]> {
  const client = getEvmClient(networkId);

  const validatorDelegationInput: ValidatorDelegationIO['input'] = {
    address: ankrStakedContract.address,
    abi: getValidatorDelegationAbi,
    functionName: 'getValidatorDelegation',
    args: [ankrStakedContract.validator, owner],
  };

  const stakingRewardsInput: StakingRewardsIO['input'] = {
    address: ankrStakedContract.address,
    abi: getStakingRewardsAbi,
    functionName: 'getStakingRewards',
    args: [ankrStakedContract.validator, owner],
  };

  const multicallResults = await client.multicall({
    contracts: [validatorDelegationInput, stakingRewardsInput],
  });

  return [multicallResults[0], multicallResults[1]];
}

export async function fetchStakedBalances(
  ethV2StakedContracts: AnkrStakedContractConfig,
  owner: Address,
  networkId: EvmNetworkIdType
) {
  const client = getEvmClient(networkId);

  const claimableAETHRewardOf = await client.readContract({
    address: ethV2StakedContracts.address,
    abi: claimableAETHRewardOfAbi,
    functionName: 'claimableAETHRewardOf',
    args: [owner],
  });

  return claimableAETHRewardOf;
}
