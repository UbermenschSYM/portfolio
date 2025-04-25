import {
  formatTokenAddress,
  networks,
  TokenPriceSource,
} from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Job, JobExecutor } from '../../Job';
import { BalancerSupportedEvmNetworkIdType, platformId } from './constants';
import { getBalancerPoolTokens } from './helpers/pools';
import { Cache } from '../../Cache';
import { tokenListInfoPrefix } from '../tokens/constants';
import getSourceWeight from '../../utils/misc/getSourceWeight';

const ttl = 1000 * 60 * 60 * 24 * 7; // 7 days

export function getPoolTokensJob(
  networkId: BalancerSupportedEvmNetworkIdType
): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const poolTokensRes = await getBalancerPoolTokens(networkId);
    const balancerTokens = poolTokensRes.flatMap((pool) => pool.poolTokens);
    if (balancerTokens.length === 0) {
      return;
    }

    const uniqueTokens = Object.values(
      balancerTokens.reduce((acc, token) => {
        acc[token.address] = token;
        return acc;
      }, {} as Record<string, (typeof balancerTokens)[number]>)
    );

    const timestamp = Date.now();
    const poolPriceSources: TokenPriceSource[] = poolTokensRes.map((pool) => ({
      address: formatTokenAddress(pool.address, networkId),
      decimals: pool.decimals,
      id: platformId,
      networkId,
      platformId,
      price: BigNumber(pool.dynamicData.totalLiquidity)
        .dividedBy(pool.dynamicData.totalShares)
        .toNumber(),
      underlyings: pool.poolTokens.map((token) => ({
        networkId,
        address: formatTokenAddress(token.address, networkId),
        decimals: token.decimals,
        price: BigNumber(token.balanceUSD).dividedBy(token.balance).toNumber(),
        amountPerLp: BigNumber(token.balance)
          .dividedBy(pool.dynamicData.totalShares)
          .toNumber(),
      })),
      timestamp,
      weight: getSourceWeight(BigNumber(pool.dynamicData.totalLiquidity)),
    }));

    const underlyingPriceSources = uniqueTokens
      .filter((token) => {
        const balanceUSD = new BigNumber(token.balanceUSD);
        const balance = new BigNumber(token.balance);
        return (
          !balanceUSD.isZero() &&
          !balance.isZero() &&
          !balanceUSD.dividedBy(balance).isZero()
        );
      })
      .map((token) => {
        const balanceUSD = new BigNumber(token.balanceUSD);
        const balance = new BigNumber(token.balance);
        const price = Number(balanceUSD.dividedBy(balance).toNumber());
        return {
          address: formatTokenAddress(token.address, networkId),
          decimals: token.decimals,
          id: platformId,
          networkId,
          platformId,
          price,
          timestamp,
          weight: 0.5,
        };
      });

    const tokenMetaDataItems = uniqueTokens.map((balancerToken) => {
      const address = formatTokenAddress(balancerToken.address, networkId);
      return {
        key: address,
        value: {
          chainId: networks[networkId].chainId,
          address,
          decimals: balancerToken.decimals,
          name: balancerToken.name,
          symbol: balancerToken.symbol,
          logoURI: balancerToken.logoURI,
          extensions: { coingeckoId: balancerToken.coingeckoId },
        },
      };
    });

    await Promise.all([
      cache.setTokenPriceSources([
        ...underlyingPriceSources,
        ...poolPriceSources,
      ]),
      cache.setItems(tokenMetaDataItems, {
        prefix: tokenListInfoPrefix,
        networkId,
        ttl,
      }),
    ]);
  };
  return {
    id: `${platformId}-tokens-${networkId}`,
    executor,
    labels: ['normal'],
  };
}
