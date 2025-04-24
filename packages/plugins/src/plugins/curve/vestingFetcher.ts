import { getAddress } from 'viem';
import { NetworkId } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { vestingEscrowAbi } from './abis';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { CRV_ADDRESS, PLATFORM_ID, VESTING_ADDRESS } from './constants';

// The lock end time is a constant in the contract.
const LOCK_END_TIME = 1628893048000;
const NETWORK_ID = NetworkId.ethereum;
const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const ownerAddress = getAddress(owner);
  const client = getEvmClient(NETWORK_ID);

  const rawBalance = await client.readContract({
    abi: vestingEscrowAbi,
    address: VESTING_ADDRESS,
    functionName: 'balanceOf',
    args: [ownerAddress],
  });

  const elementRegistry = new ElementRegistry(NETWORK_ID, PLATFORM_ID);
  const element = elementRegistry
    .addElementLiquidity({
      label: 'Vesting',
      name: 'CRV',
    })
    .addLiquidity();

  element.addAsset({
    address: CRV_ADDRESS,
    amount: rawBalance.toString(),
    attributes: { lockedUntil: LOCK_END_TIME },
  });

  return elementRegistry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-vesting`,
  networkId: NETWORK_ID,
  executor,
};

export default fetcher;
