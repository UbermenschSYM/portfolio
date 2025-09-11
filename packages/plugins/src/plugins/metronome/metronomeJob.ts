import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { Address, PublicClient } from 'viem';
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
import { isSuccessful } from '../../utils/octav/isSuccessful';

export default function getMetronomeJob(networkId: EvmNetworkIdType): Job {
  const client: PublicClient = getEvmClient(networkId);

  const executor: JobExecutor = async (cache: Cache) => {
    const [depositTokensResult, debtTokensResult] = await client.multicall({
      contracts: [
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
      ],
    });

    if (!isSuccessful(depositTokensResult) || !isSuccessful(debtTokensResult))
      return;

    // Get underlying deposit tokens and synthetic debt tokens
    const allCalls = [
      ...depositTokensResult.result.map(
        (token) =>
          ({
            address: token,
            abi: lendingAbi,
            functionName: 'underlying',
          } as const)
      ),
      ...debtTokensResult.result.map(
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

    const underlyingResults = allResults.slice(
      0,
      depositTokensResult.result.length
    );
    const syntheticResults = allResults.slice(
      depositTokensResult.result.length
    );

    const underlyingAddresses = mapToSuccess(underlyingResults) as Address[];
    const syntheticTokens = mapToSuccess(syntheticResults) as Address[];

    // --- Process Deposit Tokens ---
    let depositMarkets: MetronomeMarket[] = [];
    if (depositTokensResult.result.length > 0) {
      const existingPricesMap = await cache.getTokenPricesAsMap(
        underlyingAddresses,
        networkId
      );

      // Filter for addresses missing prices, the ones with prices don't have token and price per share functions
      const addressesNeedingPrices = underlyingAddresses.filter(
        (addr) => !existingPricesMap.get(addr)?.price
      );

      const underlyingInfoCalls = addressesNeedingPrices.flatMap((token) => [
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

      const multicallResponse = await client.multicall({
        contracts: underlyingInfoCalls,
      });

      depositMarkets = depositTokensResult.result.map((marketAddress, i) => {
        const underlyingAddress = underlyingAddresses[i];
        const underlying: UnderlyingInfo = {
          address: underlyingAddress,
        };

        const matchingIndex = addressesNeedingPrices.indexOf(underlyingAddress);
        if (matchingIndex !== -1) {
          const baseIndex = matchingIndex * 3;
          const [underlyingTokenAddress, pricePerShare, decimals] = [
            multicallResponse[baseIndex],
            multicallResponse[baseIndex + 1],
            multicallResponse[baseIndex + 2],
          ];

          if (
            isSuccessful(underlyingTokenAddress) &&
            isSuccessful(pricePerShare) &&
            isSuccessful(decimals)
          ) {
            underlying.underlyingTokenAddress =
              underlyingTokenAddress.result.toString() as Address;
            underlying.pricePerShare = pricePerShare.result.toString();
            underlying.decimals = Number(decimals.result);
          }
        }

        return {
          marketAddress,
          underlying,
          category: 'lend',
        };
      });
    }

    const borrowMarkets = debtTokensResult.result.map((marketAddress, i) => {
      return {
        marketAddress,
        underlying: {
          address: syntheticTokens[i], // Synthetic token is the 'underlying' for borrow
        },
        category: 'borrow',
      };
    });

    await cache.setItem(
      METRONOME_MARKETS_KEY,
      [...depositMarkets, ...borrowMarkets],
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-markets`,
    executor,
    labels: ['normal'],
  };
}
