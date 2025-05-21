import {
  Address,
  ContractFunctionConfig,
  MulticallResult,
  getAddress,
} from 'viem';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { positionsAbi, tokenOfOwnerByIndexAbi } from './abis';
import {
  PoolAndPosition,
  Position,
  PositionData,
  UniswapNetworkConfig,
} from './types';
import { getRewardAmountsFromPosition } from './helpers';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { zeroBigInt } from '../../utils/misc/constants';
import { isSuccessful } from '../../utils/octav/isSuccessful';
import { getBalances } from '../../utils/evm/getBalances';

export function getUniV3PositionsFetcher(
  config: UniswapNetworkConfig,
  platformId: string,
  version: string
): Fetcher {
  const { networkId } = config;

  const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
    const client = getEvmClient(networkId);
    const ownerAddress = getAddress(owner);

    // Get the number of positions on all pools
    const [nbrOfPositions] = await getBalances(
      ownerAddress,
      [config.positionManager],
      networkId
    );

    if (!nbrOfPositions || nbrOfPositions === zeroBigInt) return [];

    // all position token IDs owned by this address
    const tokensOfOwnerRes = await client.multicall({
      contracts: Array.from({ length: Number(nbrOfPositions) }, (_, index) => ({
        address: config.positionManager,
        abi: tokenOfOwnerByIndexAbi,
        functionName: 'tokenOfOwnerByIndex',
        args: [ownerAddress, BigInt(index)],
      })),
    });

    // Get each pool data (tokens, ticks), with the tokenIndex
    const positionsRes = await client.multicall({
      contracts: tokensOfOwnerRes
        .filter(isSuccessful)
        .map<ContractFunctionConfig<typeof positionsAbi, 'positions'>>(
          (tokenRes) => ({
            address: config.positionManager,
            abi: positionsAbi,
            functionName: 'positions',
            args: [tokenRes.result],
          })
        ),
    });

    // Map successful responses to Position objects and filter those with no liquidity
    const positions: Position[] = positionsRes
      .filter(isSuccessful)
      .map((posRes) => ({
        nonce: posRes.result[0],
        operator: posRes.result[1],
        token0: posRes.result[2],
        token1: posRes.result[3],
        fee: posRes.result[4],
        tickLower: posRes.result[5],
        tickUpper: posRes.result[6],
        liquidity: posRes.result[7],
        feeGrowthInside0LastX128: posRes.result[8],
        feeGrowthInside1LastX128: posRes.result[9],
        tokensOwed0: posRes.result[10],
        tokensOwed1: posRes.result[11],
      }))
      .filter((position) => position.liquidity !== zeroBigInt); // Filter positions with no liquidity

    if (positions.length === 0) return [];

    // pool addresses for each position
    const poolsAddressesRes = (await client.multicall({
      contracts: positions.map((position) => ({
        address: config.factory,
        abi: config.getPoolsAbi,
        functionName: 'getPool',
        args: [position.token0, position.token1, position.fee],
      })),
    })) as MulticallResult<Address>[];

    const poolsAndPositions: PoolAndPosition[] = [];
    poolsAddressesRes.forEach((poolRes, index) => {
      if (isSuccessful(poolRes)) {
        poolsAndPositions.push({
          userPosition: positions[index],
          poolAddress: poolRes.result,
        });
      }
    });

    const positionsData: PositionData[] = await config.getPositionsData(
      poolsAndPositions,
      client
    );

    const registry = new ElementRegistry(networkId, platformId);

    for (const positionData of positionsData) {
      const { token0, token1, tickLower, tickUpper, liquidity } =
        positionData.userPosition;

      const { tick } = positionData.poolInfo.slot0;

      const liquidityElement = registry
        .addElementConcentratedLiquidity()
        .setLiquidity({
          addressA: token0,
          addressB: token1,
          liquidity: liquidity.toString(),
          tickCurrentIndex: Number(tick),
          tickLowerIndex: Number(tickLower),
          tickUpperIndex: Number(tickUpper),
        });

      const [rewardsToken0, rewardsToken1] =
        getRewardAmountsFromPosition(positionData);

      liquidityElement.addRewardAsset({
        address: token0,
        amount: rewardsToken0.toString(),
      });

      liquidityElement.addRewardAsset({
        address: token1,
        amount: rewardsToken1.toString(),
      });
    }

    return registry.getElements(cache);
  };

  return {
    executor,
    id: `${platformId}-${networkId}-positions-${version.toLowerCase()}`,
    networkId,
  };
}
