export const lockingControllerAbi = [
  {
    inputs: [],
    name: 'getEnabledBuckets',
    outputs: [{ internalType: 'uint32[]', name: '', type: 'uint32[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint32', name: '_unwindingEpochs', type: 'uint32' }],
    name: 'buckets',
    outputs: [
      { internalType: 'address', name: 'shareToken', type: 'address' },
      { internalType: 'uint256', name: 'totalReceiptTokens', type: 'uint256' },
      { internalType: 'uint256', name: 'multiplier', type: 'uint256' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    name: 'exchangeRate',
    inputs: [{ internalType: 'uint32', name: '_unwindingEpochs', type: 'uint32' }],
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    name: 'receiptToken',
    inputs: [],
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  }
] as const;