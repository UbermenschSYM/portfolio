import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { RenzoStakedContractConfig } from './types';
import { getEvmClient } from '../../utils/clients';
import {
  activeStakeAbi,
  getOutstandingWithdrawRequestsAbi,
  getRateAbi,
  withdrawRequestAbi,
} from './abis';
import { Address } from 'viem';
import { getBalances } from '../../utils/evm/getBalances';
import { MulticallIO } from '../../utils/octav/types/multicallIO';
import { zeroBigInt } from '../../utils/misc/constants';

type ActiveStakeIO = MulticallIO<typeof activeStakeAbi, 'activeStake'>;
type OutstandingWithdrawRequestsIO = MulticallIO<
  typeof getOutstandingWithdrawRequestsAbi,
  'getOutstandingWithdrawRequests'
>;
type GetRateIO = MulticallIO<typeof getRateAbi, 'getRate'>;

interface BalanceRate {
  contract: RenzoStakedContractConfig;
  balance: bigint | null;
  rate: bigint | undefined;
}

export async function fetchStakedBalances(
  stakedContracts: RenzoStakedContractConfig[],
  owner: Address,
  networkId: EvmNetworkIdType
): Promise<BalanceRate[]> {
  const client = getEvmClient(networkId);

  const contractAddresses = stakedContracts.map((contract) => contract.address);
  const contractsWithRates = stakedContracts
    .filter((contract) => contract.hasExchangeRate)
    .map((contract) => contract.address);

  const rateInputs: GetRateIO['input'][] = contractsWithRates.map(
    (address) => ({
      address,
      abi: getRateAbi,
      functionName: 'getRate',
    })
  );

  const [balances, rateResults] = await Promise.all([
    getBalances(owner, contractAddresses, networkId),
    client.multicall({ contracts: rateInputs }),
  ]);

  const addressToRate: Record<string, bigint> = {};

  for (let i = 0; i < rateResults.length; i++) {
    const result = rateResults[i];
    if (
      result.status === 'failure' ||
      !result.result ||
      result.result === zeroBigInt
    )
      continue;
    const address = contractsWithRates[i];
    addressToRate[address] = result.result;
  }

  return stakedContracts
    .map((contract, index) => {
      const item: BalanceRate = {
        contract,
        balance: balances[index],
        rate: undefined,
      };

      if (contract.hasExchangeRate) {
        item.rate = addressToRate[contract.address] || undefined;
      }

      return item;
    })
    .filter((item) => item.balance && item.balance !== zeroBigInt);
}

export async function fetchActiveStakeAndOutstandingWithdrawRequests(
  activeStakeContractAddress: Address,
  depositContractAddress: Address,
  owner: Address,
  networkId: EvmNetworkIdType
): Promise<[ActiveStakeIO['output'], OutstandingWithdrawRequestsIO['output']]> {
  const client = getEvmClient(networkId);

  const activeStakeInput: ActiveStakeIO['input'] = {
    address: activeStakeContractAddress,
    abi: activeStakeAbi,
    functionName: 'activeStake',
    args: [owner],
  };

  const withdrawRequestsInput: OutstandingWithdrawRequestsIO['input'] = {
    address: depositContractAddress,
    abi: getOutstandingWithdrawRequestsAbi,
    functionName: 'getOutstandingWithdrawRequests',
    args: [owner],
  };

  const multicallResults = await client.multicall({
    contracts: [activeStakeInput, withdrawRequestsInput],
  });

  return [multicallResults[0], multicallResults[1]];
}

export async function fetchWithdrawRequests(
  depositContractAddress: Address,
  owner: Address,
  numOfRequests: bigint,
  networkId: EvmNetworkIdType
): Promise<Array<{ token: Address; balance: bigint }>> {
  if (numOfRequests === zeroBigInt) return [];

  const client = getEvmClient(networkId);

  const withdrawRequestsAnswers = await client.multicall({
    contracts: Array.from({ length: Number(numOfRequests) }, (_, index) => ({
      address: depositContractAddress,
      abi: withdrawRequestAbi,
      functionName: 'withdrawRequests',
      args: [owner, BigInt(index)],
    })),
  });

  return withdrawRequestsAnswers.flatMap((req) => {
    if (req.status !== 'success' || !req.result) return [];

    const token = req.result[0];
    const balance = req.result[2];

    if (!token || !balance) return [];

    return [{ token, balance }];
  });
}
