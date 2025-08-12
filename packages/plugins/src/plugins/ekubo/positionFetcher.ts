import { NetworkId } from '@sonarwatch/portfolio-core';
import { Contract } from 'starknet';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { Cache } from '../../Cache';
import { EKUBO_POSITIONS_CONTRACT, platformId } from './constants';
import { getClientStarknet } from '../../utils/clients';
import { positionsAbi } from './abi/positions';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { fetchPositionsByOwner, toV3Tick } from './helper';

const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const client = getClientStarknet();

  const positions = await fetchPositionsByOwner(owner);

  if (!positions.length) return [];

  const registry = new ElementRegistry(NetworkId.starknet, platformId);

  const contract = new Contract(
    positionsAbi,
    EKUBO_POSITIONS_CONTRACT,
    client
  ).typedv2(positionsAbi);

  const response = await contract.get_tokens_info(
    positions.map((position) => ({
      id: position.id,
      pool_key: position.pool_key,
      bounds: {
        upper: {
          mag: Math.abs(position.bounds.upper),
          sign: position.bounds.upper < 0,
        },
        lower: {
          mag: Math.abs(position.bounds.lower),
          sign: position.bounds.lower < 0,
        },
      },
    }))
  );

  positions.forEach((position, index) => {
    const tokenInfo = response[index];
    if (!tokenInfo) return;

    const liquidityElement = registry
      .addElementConcentratedLiquidity()
      .setLiquidity({
        addressA: position.pool_key.token0,
        addressB: position.pool_key.token1,
        liquidity: BigInt(tokenInfo.liquidity).toString(),
        // sign true means negative
        tickCurrentIndex: toV3Tick(
          (tokenInfo.pool_price.tick.sign
            ? -tokenInfo.pool_price.tick.mag
            : tokenInfo.pool_price.tick.mag
          ).toString()
        ),
        tickLowerIndex: toV3Tick(position.bounds.lower),
        tickUpperIndex: toV3Tick(position.bounds.upper),
      });

    liquidityElement.addRewardAsset({
      address: position.pool_key.token0,
      amount: BigInt(tokenInfo.fees0).toString(),
    });

    liquidityElement.addRewardAsset({
      address: position.pool_key.token1,
      amount: BigInt(tokenInfo.fees1).toString(),
    });
  });

  return registry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${platformId}-positions`,
  networkId: NetworkId.starknet,
  executor,
};

export default fetcher;
