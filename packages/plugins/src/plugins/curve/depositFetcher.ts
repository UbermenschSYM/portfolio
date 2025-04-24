import {
  Address,
  ContractFunctionConfig,
  MulticallResult,
  getAddress,
} from 'viem';
import { NetworkId } from '@sonarwatch/portfolio-core';
import { Cache } from '../../Cache';
import { Fetcher, FetcherExecutor } from '../../Fetcher';
import { getEvmClient } from '../../utils/clients';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';
import { zeroBigInt } from '../../utils/misc/constants';
import { vestingSplitterABI } from './abis';
import { PLATFORM_ID, VESTING_SPLITTER_CONTRACTS } from './constants';

const networkId = NetworkId.ethereum;
const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const ownerAddress = getAddress(owner);
  const client = getEvmClient(networkId);

  const responses = await client.multicall({
    contracts: VESTING_SPLITTER_CONTRACTS.flatMap<
      ContractFunctionConfig<typeof vestingSplitterABI>
    >((address) => [
      {
        address,
        abi: vestingSplitterABI,
        functionName: 'balanceOf',
        args: [ownerAddress],
      },
      {
        address,
        abi: vestingSplitterABI,
        functionName: 'TOKEN',
      },
    ]),
  });

  const elementRegistry = new ElementRegistry(networkId, PLATFORM_ID);
  const numContracts = VESTING_SPLITTER_CONTRACTS.length;

  for (let i = 0; i < numContracts; i++) {
    const balanceResp = responses[i * 2] as MulticallResult<bigint>;
    const tokenResp = responses[i * 2 + 1] as MulticallResult<Address>;

    if (balanceResp.error || tokenResp.error) continue;

    const rawBalance = balanceResp.result;
    if (rawBalance === zeroBigInt) continue;
    const token = getAddress(tokenResp.result);

    const element = elementRegistry.addElementMultiple({
      label: 'Deposit',
    });

    element.addAsset({
      address: getAddress(token),
      amount: rawBalance.toString(),
    });
  }

  return elementRegistry.getElements(cache);
};
const fetcher: Fetcher = {
  id: `${PLATFORM_ID}-deposit`,
  networkId,
  executor,
};

export default fetcher;
