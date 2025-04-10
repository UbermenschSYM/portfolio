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
} from './abis';
import { MulticallIO } from '../../utils/octav/types/multicallIO';

type ValidatorDelegationIO = MulticallIO<
  typeof getValidatorDelegationAbi,
  'getValidatorDelegation'
>;
type StakingRewardsIO = MulticallIO<
  typeof getStakingRewardsAbi,
  'getStakingRewards'
>;
type ClaimableAETHRewardOfIO = MulticallIO<
  typeof claimableAETHRewardOfAbi,
  'claimableAETHRewardOf'
>;
interface ContractBalance {
  contract: AnkrStakedContractConfig;
  balance: bigint;
}

export async function fetchBalances(
  v2StakedContracts: AnkrStakedContractConfig[],
  owner: Address,
  networkId: EvmNetworkIdType
): Promise<ContractBalance[]> {
  const contractAddresses = v2StakedContracts.map(
    (contract) => contract.address
  );
  const balances = await getBalances(owner, contractAddresses, networkId);

  return v2StakedContracts
    .map((contract, index) => ({ contract, balance: balances[index] }))
    .filter(
      (item): item is ContractBalance =>
        item.balance !== null && item.balance !== zeroBigInt
    );
}

export async function fetchBalancesAndRewards(
  ankrStakedContract: AnkrANKRStakedContractConfig,
  ethStakedContract: AnkrStakedContractConfig,
  owner: Address,
  networkId: EvmNetworkIdType
): Promise<
  [
    ValidatorDelegationIO['output'],
    StakingRewardsIO['output'],
    ClaimableAETHRewardOfIO['output']
  ]
> {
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

  const claimableAETHRewardOfInput: ClaimableAETHRewardOfIO['input'] = {
    address: ethStakedContract.address,
    abi: claimableAETHRewardOfAbi,
    functionName: 'claimableAETHRewardOf',
    args: [owner],
  };

  const multicallResults = await client.multicall({
    contracts: [
      validatorDelegationInput,
      stakingRewardsInput,
      claimableAETHRewardOfInput,
    ],
  });

  return [multicallResults[0], multicallResults[1], multicallResults[2]];
}
