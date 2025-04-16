export const ytAbi = [
  {
    inputs: [
      { internalType: 'address', name: 'user', type: 'address' },
      { internalType: 'bool', name: 'redeemInterest', type: 'bool' },
      { internalType: 'bool', name: 'redeemRewards', type: 'bool' },
    ],
    name: 'redeemDueInterestAndRewards',
    outputs: [
      { internalType: 'uint256', name: 'interestOut', type: 'uint256' },
      { internalType: 'uint256[]', name: 'rewardsOut', type: 'uint256[]' },
    ],
    stateMutability: 'view', // modified from 'payable' to 'view'
    type: 'function',
  },
] as const;

export const syAbi = [
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'claimRewards',
    outputs: [
      { internalType: 'uint256[]', name: 'rewardAmounts', type: 'uint256[]' },
    ],
    stateMutability: 'view', // modified from 'payable' to 'view'
    type: 'function',
  },
] as const;

export const lpAbi = [
  {
    inputs: [{ internalType: 'address', name: 'user', type: 'address' }],
    name: 'redeemRewards',
    outputs: [{ internalType: 'uint256[]', name: '', type: 'uint256[]' }],
    stateMutability: 'view', // modified from 'payable' to 'view'
    type: 'function',
  },
] as const;

export const rewardTokensAbi = [
  {
    inputs: [],
    name: 'getRewardTokens',
    outputs: [{ internalType: 'address[]', name: '', type: 'address[]' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const vePendleAbi = [
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'positionData',
    outputs: [
      { internalType: 'uint128', name: 'amount', type: 'uint128' },
      { internalType: 'uint128', name: 'expiry', type: 'uint128' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const merkleAbi = [
  {
    inputs: [],
    name: 'merkleRoot',
    outputs: [{ internalType: 'bytes32', name: '', type: 'bytes32' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'claimed',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;
