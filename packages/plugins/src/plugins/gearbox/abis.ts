export const yieldPoolV3ABI = [
  {
    inputs: [],
    name: 'asset',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'shares', type: 'uint256' }],
    name: 'convertToAssets',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'name',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const farmingPoolABI = [
  {
    inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'stakingToken',
    outputs: [{ internalType: 'contract IERC20', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'name',
    outputs: [{ internalType: 'string', name: '', type: 'string' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'rewardsToken',
    outputs: [{ internalType: 'contract IERC20', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
    name: 'farmed',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const lpPoolABI = [
  {
    inputs: [],
    name: 'dieselToken',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getDieselRate_RAY',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'underlyingToken',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'amount', type: 'uint256' }],
    name: 'fromDiesel',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const versionABI = [
  {
    inputs: [],
    name: 'version',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const creditManagerV301ABI = [
  {
    inputs: [],
    name: 'underlying',
    outputs: [{ internalType: 'address', name: '', type: 'address' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'uint256', name: 'tokenMask', type: 'uint256' }],
    name: 'collateralTokenByMask',
    outputs: [
      { internalType: 'address', name: 'token', type: 'address' },
      { internalType: 'uint16', name: 'liquidationThreshold', type: 'uint16' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'creditAccounts',
    outputs: [{ internalType: 'address[]', name: '', type: 'address[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ internalType: 'address', name: '', type: 'address' }],
    name: 'creditAccountInfo',
    outputs: [
      { internalType: 'uint256', name: 'debt', type: 'uint256' },
      {
        internalType: 'uint256',
        name: 'cumulativeIndexLastUpdate',
        type: 'uint256',
      },
      {
        internalType: 'uint128',
        name: 'cumulativeQuotaInterest',
        type: 'uint128',
      },
      { internalType: 'uint128', name: 'quotaFees', type: 'uint128' },
      { internalType: 'uint256', name: 'enabledTokensMask', type: 'uint256' },
      { internalType: 'uint16', name: 'flags', type: 'uint16' },
      { internalType: 'uint64', name: 'lastDebtUpdate', type: 'uint64' },
      { internalType: 'address', name: 'borrower', type: 'address' },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      { internalType: 'address', name: 'creditAccount', type: 'address' },
      { internalType: 'enum CollateralCalcTask', name: 'task', type: 'uint8' },
    ],
    name: 'calcDebtAndCollateral',
    outputs: [
      {
        components: [
          { internalType: 'uint256', name: 'debt', type: 'uint256' },
          {
            internalType: 'uint256',
            name: 'cumulativeIndexNow',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'cumulativeIndexLastUpdate',
            type: 'uint256',
          },
          {
            internalType: 'uint128',
            name: 'cumulativeQuotaInterest',
            type: 'uint128',
          },
          { internalType: 'uint256', name: 'accruedInterest', type: 'uint256' },
          { internalType: 'uint256', name: 'accruedFees', type: 'uint256' },
          { internalType: 'uint256', name: 'totalDebtUSD', type: 'uint256' },
          { internalType: 'uint256', name: 'totalValue', type: 'uint256' },
          { internalType: 'uint256', name: 'totalValueUSD', type: 'uint256' },
          { internalType: 'uint256', name: 'twvUSD', type: 'uint256' },
          {
            internalType: 'uint256',
            name: 'enabledTokensMask',
            type: 'uint256',
          },
          {
            internalType: 'uint256',
            name: 'quotedTokensMask',
            type: 'uint256',
          },
          {
            internalType: 'address[]',
            name: 'quotedTokens',
            type: 'address[]',
          },
          {
            internalType: 'address',
            name: '_poolQuotaKeeper',
            type: 'address',
          },
        ],
        internalType: 'struct CollateralDebtData',
        name: 'cdd',
        type: 'tuple',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const rewardsAirdropDistributorAbi = [
  {
    inputs: [
      {
        internalType: 'address',
        name: '',
        type: 'address',
      },
    ],
    name: 'claimed',
    outputs: [
      {
        internalType: 'uint256',
        name: '',
        type: 'uint256',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'merkleRoot',
    outputs: [
      {
        internalType: 'bytes32',
        name: '',
        type: 'bytes32',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;

export const contractsRegistryABI = [
  {
    inputs: [],
    name: 'getPools',
    outputs: [{ internalType: 'address[]', name: '', type: 'address[]' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'getCreditManagers',
    outputs: [
      {
        internalType: 'address[]',
        name: '',
        type: 'address[]',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
] as const;
