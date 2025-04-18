export const managerAbi = [
  {
    inputs: [],
    name: 'subscriptionRequestCounter',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'bytes32', name: '', type: 'bytes32' }],
    name: 'depositIdToDepositor',
    outputs: [
      { internalType: 'address', name: 'user', type: 'address' },
      {
        internalType: 'uint256',
        name: 'amountDepositedMinusFees',
        type: 'uint256',
      },
      { internalType: 'uint256', name: 'priceId', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const rusdyTokenAbi = [
  {
    inputs: [],
    name: 'USDY_TO_RUSDY_SHARES_MULTIPLIER',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: '_rUSDYAmount', type: 'uint256' },
    ],
    name: 'getSharesByRUSDY',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const rousgTokenAbi = [
  {
    inputs: [],
    name: 'OUSG_TO_ROUSG_SHARES_MULTIPLIER',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'uint256', name: '_rOUSGAmount', type: 'uint256' },
    ],
    name: 'getSharesByROUSG',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;
