import BigNumber from 'bignumber.js';

import {
  EvmNetworkIdType,
  formatEvmTokenAddress,
  TokenPriceSource,
  TokenPriceUnderlying,
} from '@sonarwatch/portfolio-core';

import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';

import { getEvmClient } from '../../utils/clients';
import {
  PLATFORM_ID,
  PORTFOLIO_POSITIONS_CACHE_KEY,
  portfolioRegistryAddress,
} from './constant';
import { portfolioAbi, portfolioRegistryAbi } from './abis';
import { Address, ContractFunctionConfig } from 'viem';
import { isSuccessful } from '../../utils/octav/isSuccessful';

export default function getPortfolioPositionJob(
  networkId: EvmNetworkIdType
): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const portfolioRegistryAddresses = portfolioRegistryAddress[networkId];
    if (!portfolioRegistryAddresses)
      throw new Error(`No portfolio registry addresses found for ${networkId}`);

    const portfolioAddresses: Address[] = [];

    const tokenPriceSources = await Promise.all(
      portfolioRegistryAddresses.map(async (address) => {
        const portfolioCount = await client.readContract({
          abi: portfolioRegistryAbi,
          address,
          functionName: 'portfolioId',
        });

        const portfolioIdRange = Array.from(
          { length: Number(portfolioCount) },
          (_, i) => i
        );

        const vaultCalls = portfolioIdRange.flatMap<
          ContractFunctionConfig<typeof portfolioRegistryAbi>
        >((id) => [
          {
            abi: portfolioRegistryAbi,
            address,
            functionName: 'getPortfolioList',
            args: [BigInt(id)],
          },
        ]);

        const multicallResponse = await client.multicall({
          contracts: vaultCalls,
        });

        const portfolioAddressResponses = multicallResponse
          .filter(isSuccessful)
          .map((r) => r.result) as Address[];

        portfolioAddresses.push(...portfolioAddressResponses);

        const portfolioInfoCalls = portfolioAddressResponses.flatMap<
          ContractFunctionConfig<typeof portfolioAbi>
        >((address) => [
          {
            abi: portfolioAbi,
            address,
            functionName: 'vault',
          },
          {
            abi: portfolioAbi,
            address,
            functionName: 'getTokens',
          },
          {
            abi: portfolioAbi,
            address,
            functionName: 'totalSupply',
          },
          {
            abi: portfolioAbi,
            address,
            functionName: 'decimals',
          },
        ]);

        const portfolioInfoResponses = await client.multicall({
          contracts: portfolioInfoCalls,
        });

        const tokenPriceSources: TokenPriceSource[] = [];

        for (let i = 0; i < portfolioAddressResponses.length; i++) {
          const portfolioAddress = portfolioAddresses[i];

          const vaultAddressRaw = portfolioInfoResponses[i * 4];
          const underlyingTokensRaw = portfolioInfoResponses[i * 4 + 1];
          const totalSupplyRaw = portfolioInfoResponses[i * 4 + 2];
          const decimalsRaw = portfolioInfoResponses[i * 4 + 3];

          if (
            !isSuccessful(vaultAddressRaw) ||
            !isSuccessful(underlyingTokensRaw) ||
            !isSuccessful(totalSupplyRaw) ||
            !isSuccessful(decimalsRaw)
          )
            continue;

          const vaultAddress = vaultAddressRaw.result as Address;
          const underlyingTokens = underlyingTokensRaw.result as Address[];
          const totalSupply = totalSupplyRaw.result as bigint;
          const decimals = decimalsRaw.result as number;

          if (totalSupply === 0n) continue;

          const tokenPrices = await cache.getTokenPricesAsMap(
            underlyingTokens,
            networkId
          );

          try {
            const reserves = await client.readContract({
              abi: portfolioAbi,
              address: portfolioAddress,
              functionName: 'getTokenBalancesOf',
              args: [underlyingTokens, vaultAddress],
            });

            const underlyings = reserves
              .map((reserve, i) => {
                const tokenPrice = tokenPrices.get(underlyingTokens[i]);
                if (!tokenPrice) return null;

                return {
                  networkId,
                  address: underlyingTokens[i],
                  decimals: tokenPrice.decimals,
                  price: tokenPrice.price,
                  amountPerLp: new BigNumber(reserve.toString())
                    .div(totalSupply.toString())
                    .toNumber(),
                };
              })
              .filter((u) => u !== null) as TokenPriceUnderlying[];

            if (
              underlyings.length !== underlyingTokens.length ||
              underlyings.length === 0
            )
              continue;

            tokenPriceSources.push({
              id: PLATFORM_ID,
              weight: 1,
              address: formatEvmTokenAddress(portfolioAddress),
              networkId,
              platformId: PLATFORM_ID,
              decimals,
              price: underlyings.reduce(
                (acc: number, u) => u.price * u.amountPerLp + acc,
                0
              ),
              timestamp: Date.now(),
              underlyings,
              label: 'Vault',
            });
          } catch (error) {
            continue;
          }
        }

        return tokenPriceSources;
      })
    );

    await cache.setTokenPriceSources(tokenPriceSources.flat());
    await cache.setItem(
      PORTFOLIO_POSITIONS_CACHE_KEY,
      tokenPriceSources.flat(),
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-portfolio-positions`,
    executor,
    labels: ['normal'],
  };
}
