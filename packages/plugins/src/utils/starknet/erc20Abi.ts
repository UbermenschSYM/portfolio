export const balanceOfErc20ABIStark = [
  {
    name: 'balanceOf',
    type: 'function',
    inputs: [
      {
        name: 'account',
        type: 'core::starknet::contract_address::ContractAddress',
      },
    ],
    outputs: [
      {
        type: 'core::integer::u256',
      },
    ],
    state_mutability: 'view',
  },
] as const;

export const decimalsErc20ABIStark = [
  {
    name: 'decimals',
    type: 'function',
    inputs: [],
    outputs: [
      {
        type: 'core::integer::u8',
      },
    ],
    state_mutability: 'view',
  },
] as const;
