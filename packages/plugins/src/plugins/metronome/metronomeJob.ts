import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Address, ContractFunctionConfig, PublicClient } from 'viem';
import { Cache } from '../../Cache';
import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { lendingAbi } from './abis';
import {
  PLATFORM_ID,
  METRONOME_MARKETS_KEY,
  MARKET_ADDRESS,
} from './constants';
import { MetronomeMarket, UnderlyingInfo } from './types';
import { mapToSuccess } from '../../utils/octav/mapToSuccess';
import {
  executeAndSplitMulticall,
  executeGroupedMulticall,
} from '../../utils/octav/splitMulticallResult';

export default function getMetronomeJob(networkId: EvmNetworkIdType): Job {
  const client: PublicClient = getEvmClient(networkId);

  const executor: JobExecutor = async (cache: Cache) => {
    // Fetch Deposit and Debt Token Lists
    const marketCalls = [
      {
        address: MARKET_ADDRESS,
        abi: lendingAbi,
        functionName: 'getDepositTokens',
      },
      {
        address: MARKET_ADDRESS,
        abi: lendingAbi,
        functionName: 'getDebtTokens',
      },
    ];

    const [depositTokensResult, debtTokensResult] =
      await executeAndSplitMulticall(client, marketCalls);

    const depositTokens = mapToSuccess(depositTokensResult).flat() as Address[];
    const debtTokens = mapToSuccess(debtTokensResult).flat() as Address[];

    // Get underlying deposit tokens and synthetic debt tokens
    const allCalls = [
      ...depositTokens.map(
        (token) =>
          ({
            address: token,
            abi: lendingAbi,
            functionName: 'underlying',
          } as const)
      ),
      ...debtTokens.map(
        (token) =>
          ({
            address: token,
            abi: lendingAbi,
            functionName: 'syntheticToken',
          } as const)
      ),
    ];

    const allResults = await client.multicall({
      contracts: allCalls,
    });

    const underlyingResults = allResults.slice(0, depositTokens.length);
    const syntheticResults = allResults.slice(depositTokens.length);

    const underlyingAddresses = mapToSuccess(underlyingResults) as Address[];
    const syntheticTokens = mapToSuccess(syntheticResults) as Address[];

    const markets: MetronomeMarket[] = [];

    // --- Process Deposit Tokens ---
    if (depositTokens && depositTokens.length > 0) {
      // First get existing prices from cache
      const existingPricesMap = await cache.getTokenPricesAsMap(
        underlyingAddresses,
        networkId
      );

      // Filter for addresses missing prices, the ones with prices don't have token and price per share functions
      const addressesNeedingPrices = underlyingAddresses.filter(
        (addr) => !existingPricesMap.get(addr)?.price
      );

      let newTokenAddresses: Address[] = [];
      let pricePerShares: bigint[] = [];
      let decimals: number[] = [];
      if (addressesNeedingPrices.length > 0) {
        const underlyingInfoCalls = addressesNeedingPrices.map<
          ContractFunctionConfig<typeof lendingAbi>[]
        >((token) => [
          {
            address: token,
            abi: lendingAbi,
            functionName: 'token',
          } as const,
          {
            address: token,
            abi: lendingAbi,
            functionName: 'pricePerShare',
          } as const,
          {
            address: token,
            abi: lendingAbi,
            functionName: 'decimals',
          } as const,
        ]);

        [newTokenAddresses, pricePerShares, decimals] =
          await executeGroupedMulticall<[Address, bigint, number]>(
            client,
            underlyingInfoCalls
          );
      }

      depositTokens.forEach((marketAddress, i) => {
        const underlying: UnderlyingInfo = {
          address: underlyingAddresses[i],
        };

        const matchingIndex = addressesNeedingPrices.findIndex(
          (addr) => addr === underlyingAddresses[i]
        );
        if (matchingIndex !== -1) {
          underlying.underlyingTokenAddress = newTokenAddresses[matchingIndex];
          underlying.pricePerShare = pricePerShares[matchingIndex].toString();
          underlying.decimals = decimals[matchingIndex];
        }

        markets.push({
          marketAddress,
          underlying,
          category: 'lend',
        });
      });
    }

    // --- Process Debt Tokens ---
    if (debtTokens && debtTokens.length > 0) {
      debtTokens.forEach((marketAddress, i) => {
        markets.push({
          marketAddress,
          underlying: {
            address: syntheticTokens[i], // Synthetic token is the 'underlying' for borrow
          },
          category: 'borrow',
        });
      });
    }

    await cache.setItem(METRONOME_MARKETS_KEY, markets, {
      prefix: PLATFORM_ID,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-markets`,
    executor,
    labels: ['normal'],
  };
}
