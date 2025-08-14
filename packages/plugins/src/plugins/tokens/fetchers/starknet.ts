import { walletTokensPlatformId, NetworkId } from '@sonarwatch/portfolio-core';
import {
  Contract,
  BigNumberish,
  CairoUint256,
  ProviderInterface,
} from 'starknet';
import { Fetcher, FetcherExecutor } from '../../../Fetcher';
import { Cache } from '../../../Cache';
import { TokenList } from '../types';
import { tokenListsPrefix } from '../constants';
import getClientStarknetMulticall from '../../../utils/clients/getClientStarknetMulticall';
import { ElementRegistry } from '../../../utils/elementbuilder/ElementRegistry';
import { balanceOfErc20ABIStark } from '../../../utils/starknet/erc20Abi';
import { zeroBigInt } from '../../../utils/misc/constants';

const executor: FetcherExecutor = async (owner: string, cache: Cache) => {
  const tokenList = await cache.getItem<TokenList>(NetworkId.starknet, {
    prefix: tokenListsPrefix,
  });

  if (!tokenList || tokenList.tokens.length === 0) {
    throw new Error('No tokens found');
  }

  const addresses = tokenList.tokens.map((token) => token.address);

  const multicallClient = getClientStarknetMulticall();

  const calls = addresses.map((contract) => {
    const contractClient = new Contract(
      balanceOfErc20ABIStark,
      contract,
      multicallClient as unknown as ProviderInterface
    ).typedv2(balanceOfErc20ABIStark);

    return contractClient.balanceOf(owner);
  });

  const results = await Promise.allSettled(calls);

  const registry = new ElementRegistry(
    NetworkId.starknet,
    walletTokensPlatformId
  );

  const element = registry.addElementMultiple({
    label: 'Wallet',
  });

  results.forEach((result, i) => {
    if (result.status === 'rejected') return;

    // typed response is weird, number | bigint | Uint256
    // so we cast it to BigNumberish to satisfy CairoUint256 ctor, which accepts all of these
    const resultValue = result.value as BigNumberish;

    const balance = new CairoUint256(resultValue).toBigInt();

    if (balance === zeroBigInt) return;

    element.addAsset({
      address: addresses[i],
      amount: balance.toString(),
    });
  });

  return registry.getElements(cache);
};

const fetcher: Fetcher = {
  id: `${walletTokensPlatformId}-starknet`,
  networkId: NetworkId.starknet,
  executor,
};

export default fetcher;
