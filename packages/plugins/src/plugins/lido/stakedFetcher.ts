import { ethereumNetwork } from '@sonarwatch/portfolio-core';
import BigNumber from 'bignumber.js';
import { Cache } from '../../Cache';
import {
  PLATFORM_ID,
  STAKED_ADDRESSES,
  WST_ETH_ADDRESS,
  ST_MATIC_ADDRESS,
  NETWORK_ID,
} from './constants';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { getBalances } from '../../utils/evm/getBalances';
import { getWstETHAsset, getStMATICAsset } from './helper';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';

const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const client = getEvmClient(NETWORK_ID);
  const elementRegistry = new ElementRegistry(NETWORK_ID, PLATFORM_ID);
  const balancesResults = await getBalances(
    owner,
    STAKED_ADDRESSES,
    NETWORK_ID
  );

  await Promise.all(
    balancesResults.map(async (balance, index) => {
      if (!balance) return;

      const amount = new BigNumber(balance.toString());
      if (amount.isZero()) return;

      if (STAKED_ADDRESSES[index] === WST_ETH_ADDRESS) {
        await getWstETHAsset(balance, client, elementRegistry);
        return;
      }

      if (STAKED_ADDRESSES[index] === ST_MATIC_ADDRESS) {
        await getStMATICAsset(balance, client, elementRegistry);
        return;
      }

      const element = elementRegistry.addElementMultiple({
        label: 'Staked',
      });
      element.addAsset({
        address: ethereumNetwork.native.address,
        amount: amount.toString(),
      });
    })
  );

  return elementRegistry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-staked`,
  networkId: NETWORK_ID,
  executor,
};

export default fetcher;
