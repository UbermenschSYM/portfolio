import { getAddress } from 'viem';
import { NetworkId } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import {
  CRV_USD_ADDRESS,
  CRV_USD_FEE_DISTRIBUTOR_ADDRESS,
  CURVE_3CRV_ADDRESS,
  CURVE_3CRV_FEE_DISTRIBUTOR_ADDRESS,
  PLATFORM_ID,
} from './constants';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { curveFeeDistributorABI } from './abis';

/**
 * Information about curves rewards positions can be found here
 * @see https://docs.curve.finance/fees/FeeDistributor/
 * Summary:
 * - 3CRV: Old rewards positions
 * - crvUSD: New rewards positions
 */
const networkId = NetworkId.ethereum;
const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const ownerAddress = getAddress(owner);
  const client = getEvmClient(networkId);

  const [rewards3CRVResponse, rewardsCrvUSDResponse] = await client.multicall({
    contracts: [
      {
        abi: curveFeeDistributorABI,
        address: CURVE_3CRV_FEE_DISTRIBUTOR_ADDRESS,
        functionName: 'claim',
        args: [ownerAddress],
      },
      {
        abi: curveFeeDistributorABI,
        address: CRV_USD_FEE_DISTRIBUTOR_ADDRESS,
        functionName: 'claim',
        args: [ownerAddress],
      },
    ],
  });

  const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
  const element = elementRegistry.addElementMultiple({
    label: 'Rewards',
    platformId: PLATFORM_ID,
  });

  if (!rewards3CRVResponse.error) {
    element.addAsset({
      address: CURVE_3CRV_ADDRESS,
      amount: rewards3CRVResponse.result.toString(),
    });
  }

  if (!rewardsCrvUSDResponse.error) {
    element.addAsset({
      address: CRV_USD_ADDRESS,
      amount: rewardsCrvUSDResponse.result.toString(),
    });
  }

  return elementRegistry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-rewards`,
  networkId,
  executor,
};

export default fetcher;
