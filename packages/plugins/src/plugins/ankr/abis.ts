export const getValidatorDelegationAbi = [
  {
    type: 'function',
    name: 'getValidatorDelegation',
    stateMutability: 'view',
    inputs: [
      {
        name: 'validator',
        type: 'address',
      },
      {
        name: 'delegator',
        type: 'address',
      },
    ],
    outputs: [
      {
        name: 'delegatedAmount',
        type: 'uint256',
      },
      {
        name: 'atEpoch',
        type: 'uint64',
      },
    ],
  },
] as const;

export const getStakingRewardsAbi = [
  {
    type: 'function',
    name: 'getStakingRewards',
    stateMutability: 'view',
    inputs: [
      {
        name: 'validator',
        type: 'address',
      },
      {
        name: 'delegator',
        type: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
  },
] as const;

export const claimableAETHFRewardOfAbi = [
  {
    type: 'function',
    name: 'claimableAETHFRewardOf',
    stateMutability: 'view',
    inputs: [
      {
        name: 'staker',
        type: 'address',
      },
    ],
    outputs: [
      {
        name: '',
        type: 'uint256',
      },
    ],
  },
] as const;
