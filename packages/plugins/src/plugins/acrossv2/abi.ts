export const abi = {
  pooledTokens: {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'pooledTokens',
    outputs: [{ name: 'lpToken', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  balanceOf: {
    inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  getUserStake: {
    inputs: [
      { internalType: 'address', name: 'stakedToken', type: 'address' },
      { internalType: 'address', name: 'account', type: 'address' },
    ],
    name: 'getUserStake',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  getOutstandingRewards: {
    inputs: [
      { internalType: 'address', name: 'stakedToken', type: 'address' },
      { internalType: 'address', name: 'account', type: 'address' },
    ],
    name: 'getOutstandingRewards',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  rewardToken: {
    name: 'rewardToken',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
} as const;

export const pooledTokensAbi = [abi.pooledTokens];
export const balanceOfAbi = [abi.balanceOf];
