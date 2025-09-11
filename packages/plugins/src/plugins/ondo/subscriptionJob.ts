import { EvmNetworkIdType } from '@sonarwatch/portfolio-core';
import { toHex, zeroAddress } from 'viem';
import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { Cache } from '../../Cache';
import {
  CACHE_KEY_USDY_SUBSCRIPTIONS,
  configsMap,
  platformId,
} from './constants';
import { managerAbi } from './abi';
import { zeroBigInt } from '../../utils/misc/constants';
import { DepositsByAddress } from './types';
import { isSuccessful } from '../../utils/octav/isSuccessful';

const PLATFORM_ID = platformId;
/**
 * you can subscribe to mint usdy by sending usdc to the contract, the time to claim can be a few weeks
 * so we look at all the subscription requests and save the depositors and their corresponding amounts.
 */
export default function getSubscriptionJob(networkId: EvmNetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const configs = configsMap.get(networkId);
    if (!configs) {
      throw new Error(`No configuration found for network ${networkId}`);
    }

    const subscriptionRequestCount = await client.readContract({
      abi: managerAbi,
      address: configs.usdyManager,
      functionName: 'subscriptionRequestCounter',
    });

    // Create an array of indices from 0 to subscriptionRequestCount-1
    const indices = Array.from(
      { length: Number(subscriptionRequestCount) },
      (_, i) => i
    );

    const deposits = await client.multicall({
      contracts: indices.map(
        (index) =>
          ({
            address: configs.usdyManager,
            abi: managerAbi,
            functionName: 'depositIdToDepositor',
            args: [toHex(index, { size: 32 })], // convert index to bytes32 hex string
          } as const)
      ),
    });

    const depositsByAddress: DepositsByAddress = {};

    for (const deposit of deposits) {
      if (!isSuccessful(deposit)) continue;

      const [address, amountDepositedMinusFees] = deposit.result;

      // claimed deposits get set to zero, so we skip them
      if (address === zeroAddress || amountDepositedMinusFees === zeroBigInt)
        continue;

      if (!depositsByAddress[address])
        depositsByAddress[address] = zeroBigInt.toString();

      const newAmount =
        BigInt(depositsByAddress[address]) + amountDepositedMinusFees;

      depositsByAddress[address] = newAmount.toString();
    }

    await cache.setItem<DepositsByAddress>(
      CACHE_KEY_USDY_SUBSCRIPTIONS,
      depositsByAddress,
      {
        prefix: PLATFORM_ID,
        networkId,
      }
    );
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-subscription`,
    executor,
    labels: ['normal'],
  };
}
