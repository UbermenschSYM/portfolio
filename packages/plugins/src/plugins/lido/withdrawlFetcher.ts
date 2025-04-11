import { NetworkId } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import {
  PLATFORM_ID,
  ST_ETH_ADDRESS,
  WITHDRAWAL_QUEUE_ADDRESS,
} from './constants';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { withdrawlQueueAbi } from './abis';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';

const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const client = getEvmClient(NetworkId.ethereum);
  const elementRegistry = new ElementRegistry(NetworkId.ethereum, PLATFORM_ID);
  const withdrawalRequests = await client.readContract({
    abi: withdrawlQueueAbi,
    address: WITHDRAWAL_QUEUE_ADDRESS,
    functionName: 'getWithdrawalRequests',
    args: [owner as `0x${string}`],
  });
  if (withdrawalRequests.length === 0) return [];

  const withdrawalStatus = await client.readContract({
    abi: withdrawlQueueAbi,
    address: WITHDRAWAL_QUEUE_ADDRESS,
    functionName: 'getWithdrawalStatus',
    args: [withdrawalRequests],
  });
  let amount = BigNumber(0);
  withdrawalStatus.forEach((cStatus) => {
    if (cStatus.isClaimed) return;
    amount = amount.plus(cStatus.amountOfStETH.toString());
  });

  elementRegistry
    .addElementMultiple({
      label: 'Deposit',
    })
    .addAsset({
      address: ST_ETH_ADDRESS,
      amount: amount.toString(),
    });

  return elementRegistry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-withdrawls`,
  networkId: NetworkId.ethereum,
  executor,
};

export default fetcher;
