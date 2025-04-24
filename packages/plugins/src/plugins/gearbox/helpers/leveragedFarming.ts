import {
  Address,
  ContractFunctionConfig,
  MulticallResult,
  getAddress,
  zeroAddress,
} from 'viem';
import { GearboxNetworkIdType } from '../constants';
import { getEvmClient } from '../../../utils/clients';
import { creditManagerV301ABI } from '../abis';
import { CreditAccountInfoResponse, CreditManagerInfo } from '../types';
import { zeroBigInt } from '../../../utils/misc/constants';
import { balanceOfErc20ABI } from '../../../utils/evm/erc20Abi';

export async function getCreditManagersInfo(
  creditManagers: Address[],
  networkId: GearboxNetworkIdType
): Promise<CreditManagerInfo[]> {
  const MAX_ENABLED_BITS = 255;
  const client = getEvmClient(networkId);

  const underlyingCalls: ContractFunctionConfig<typeof creditManagerV301ABI>[] =
    creditManagers.map((cm) => ({
      address: cm,
      abi: creditManagerV301ABI,
      functionName: 'underlying',
    }));

  const underlyingResults = await client.multicall({
    contracts: underlyingCalls,
  });

  /**
   * For each credit manager, we query its supported collateral tokens using bitmask-based lookups.
   *
   * The function `collateralTokenByMask(uint256 tokenMask)` takes a bitmask and returns
   * the corresponding collateral token (if any) associated with that bit.
   *
   * Each bit in the `uint256` represents a potential collateral token slot — so bit 0 represents
   * token index 0, bit 1 represents index 1, and so on up to MAX_ENABLED_BITS.
   *
   * To discover all supported collateral tokens for a given credit manager, we call
   * `collateralTokenByMask()` once per bit position: by left-shifting 1 by `bit`,
   * we generate a bitmask with only that bit set (e.g. 1 << 2 = 0b100 = mask for bit 2).
   *
   * This loop builds the full list of these calls for all credit managers,
   * resulting in MAX_ENABLED_BITS × creditManagers.length total calls.
   */
  const collateralCalls: ContractFunctionConfig<typeof creditManagerV301ABI>[] =
    [];
  for (const cm of creditManagers) {
    for (let bit = 0; bit < MAX_ENABLED_BITS; bit++) {
      // eslint-disable-next-line no-bitwise
      const tokenMask = 1n << BigInt(bit);
      collateralCalls.push({
        address: cm,
        abi: creditManagerV301ABI,
        functionName: 'collateralTokenByMask',
        args: [tokenMask],
      });
    }
  }

  const collateralResults = await client.multicall({
    contracts: collateralCalls,
  });

  // Create a mapping from credit manager address to an array of collateral tokens
  const creditManagerToCollateralTokens: Record<Address, Address[]> = {};
  for (let i = 0; i < creditManagers.length; i++) {
    const cm = creditManagers[i];
    const tokens: Address[] = [];
    // For each credit manager, the relevant responses are in indices from
    // i * MAX_ENABLED_BITS to (i + 1) * MAX_ENABLED_BITS - 1
    for (let bit = 0; bit < MAX_ENABLED_BITS; bit++) {
      const index = i * MAX_ENABLED_BITS + bit;
      const response = collateralResults[index];
      // If there's an error or the returned token is the zero address, assume no token is set on that bit
      if (response.error) break;
      const token: Address = (response.result as Address[])[0];
      if (token === zeroAddress) break;
      tokens.push(token);
    }
    creditManagerToCollateralTokens[cm] = tokens;
  }

  const results: CreditManagerInfo[] = creditManagers.map((cm, index) => ({
    address: cm,
    underlyingBorrowToken: underlyingResults[index].result as Address,
    collateralTokens: creditManagerToCollateralTokens[cm].map((token) => ({
      collateralToken: token,
    })),
  }));

  return results;
}

/**
 *
 * Each credit manager has various credit accounts.
 * the user could be an owner of the credit accounts
 * There is no way on chain to query the user's credit accounts
 * directly, we need to query all of them and then check if the user is the owner
 */
export async function getCreditAccountsForManagers(
  creditManagersWithInfo: CreditManagerInfo[],
  networkId: GearboxNetworkIdType
): Promise<{
  creditAccounts: Address[];
  creditAccountsToCreditManager: Record<Address, CreditManagerInfo>;
}> {
  const client = getEvmClient(networkId);

  const multicallContracts = creditManagersWithInfo.map((cm) => ({
    abi: creditManagerV301ABI,
    address: getAddress(cm.address),
    functionName: 'creditAccounts',
  }));

  const responses = await client.multicall({ contracts: multicallContracts });

  const creditAccounts: Address[] = [];
  const creditAccountsToCreditManager: Record<string, CreditManagerInfo> = {};

  for (let i = 0; i < responses.length; i++) {
    const res = responses[i] as MulticallResult<Address[]>;
    const cmInfo = creditManagersWithInfo[i];

    if (res.error || !res.result) continue;

    for (const addr of res.result) {
      creditAccounts.push(addr);
      creditAccountsToCreditManager[addr] = cmInfo;
    }
  }

  return { creditAccounts, creditAccountsToCreditManager };
}

export async function getOwnersCreditAccounts(
  creditAccounts: Address[],
  creditAccountsToCreditManager: Record<string, CreditManagerInfo>,
  owner: string,
  networkId: GearboxNetworkIdType
): Promise<Address[]> {
  const client = getEvmClient(networkId);
  const ownerAddress = getAddress(owner);

  const creditAccountsInfoResponses = await client.multicall({
    contracts: creditAccounts.map<
      ContractFunctionConfig<typeof creditManagerV301ABI>
    >((creditAccount) => ({
      abi: creditManagerV301ABI,
      address: creditAccountsToCreditManager[creditAccount].address,
      functionName: 'creditAccountInfo',
      args: [creditAccount],
    })),
  });

  return creditAccounts.filter((creditAccount, i) => {
    const response = creditAccountsInfoResponses[
      i
    ] as MulticallResult<CreditAccountInfoResponse>;
    if (response.error) return false;

    const [, , , , , , , accountOwner] = response.result;
    return accountOwner === ownerAddress;
  });
}

export async function getCreditAccountPositions(
  ownersCreditAccounts: Address[],
  creditAccountsToCreditManager: Record<string, CreditManagerInfo>,
  networkId: GearboxNetworkIdType
): Promise<
  {
    address: Address;
    borrowToken: { address: Address; rawBalance: bigint };
    collateralTokens: { address: Address; rawBalance: bigint }[];
  }[]
> {
  const client = getEvmClient(networkId);

  const calcDebtCalls = ownersCreditAccounts.map<
    ContractFunctionConfig<typeof creditManagerV301ABI>
  >((creditAccount) => ({
    abi: creditManagerV301ABI,
    address: creditAccountsToCreditManager[creditAccount].address,
    functionName: 'calcDebtAndCollateral',
    args: [creditAccount, 1],
  }));

  const calcDebtResults = await client.multicall({ contracts: calcDebtCalls });

  const calls: {
    creditAccount: Address;
    token: Address;
    call: ContractFunctionConfig<typeof balanceOfErc20ABI>;
  }[] = [];

  for (const creditAccount of ownersCreditAccounts) {
    const cmInfo = creditAccountsToCreditManager[creditAccount];
    if (!cmInfo) continue;

    for (const token of cmInfo.collateralTokens ?? []) {
      calls.push({
        creditAccount,
        token: token.collateralToken,
        call: {
          abi: balanceOfErc20ABI,
          address: token.collateralToken,
          functionName: 'balanceOf',
          args: [creditAccount],
        },
      });
    }
  }

  const BATCH_SIZE = 30;
  const tokenBalanceResults: Record<
    string,
    { address: Address; rawBalance: bigint }[]
  > = {};

  for (let i = 0; i < calls.length; i += BATCH_SIZE) {
    const batch = calls.slice(i, i + BATCH_SIZE);
    const results = await client.multicall({
      contracts: batch.map((c) => c.call),
    });

    for (let j = 0; j < results.length; j++) {
      const { result, error } = results[j];
      const { creditAccount, token } = batch[j];
      if (error || !result || result <= zeroBigInt) continue;

      if (!tokenBalanceResults[creditAccount]) {
        tokenBalanceResults[creditAccount] = [];
      }

      tokenBalanceResults[creditAccount].push({
        address: token,
        rawBalance: result,
      });
    }
  }

  const finalResult = [];

  for (let i = 0; i < ownersCreditAccounts.length; i++) {
    const creditAccount = ownersCreditAccounts[i];
    const cmInfo = creditAccountsToCreditManager[creditAccount];
    const debtCall = calcDebtResults[i];
    if (debtCall.error || !debtCall.result) continue;

    const { debt, accruedInterest, accruedFees } = debtCall.result as {
      debt: bigint;
      accruedInterest: bigint;
      accruedFees: bigint;
    };

    finalResult.push({
      address: creditAccount,
      borrowToken: {
        address: cmInfo.underlyingBorrowToken,
        rawBalance: debt + accruedInterest + accruedFees,
      },
      collateralTokens: tokenBalanceResults[creditAccount] ?? [],
    });
  }

  return finalResult;
}
