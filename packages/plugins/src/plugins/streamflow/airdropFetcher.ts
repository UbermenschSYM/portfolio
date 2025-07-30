import { NetworkId } from '@sonarwatch/portfolio-core';
import {
  AirdropFetcher,
  AirdropFetcherExecutor,
  airdropFetcherToFetcher,
} from '../../AirdropFetcher';

import { getAirdropItems, getSolanaAirdropItems } from './helpers';
import { airdropStatics, platformId } from './constants';
import { Fetcher } from '../../Fetcher';

const solanaExecutor: AirdropFetcherExecutor = async (owner: string) =>
  getSolanaAirdropItems(owner);

const aptosExecutor: AirdropFetcherExecutor = async (owner: string) =>
  getAirdropItems(owner, NetworkId.aptos);

const suiExecutor: AirdropFetcherExecutor = async (owner: string) =>
  getAirdropItems(owner, NetworkId.sui);

const ethereumExecutor: AirdropFetcherExecutor = async (owner: string) =>
  getAirdropItems(owner, NetworkId.ethereum);

export const airdropFetcherSolana: AirdropFetcher = {
  id: `${airdropStatics.id}-${NetworkId.solana}`,
  networkId: NetworkId.solana,
  executor: solanaExecutor,
};

export const fetcherSolana: Fetcher = airdropFetcherToFetcher(
  airdropFetcherSolana,
  platformId,
  airdropFetcherSolana.id,
  airdropStatics.claimEnd
);

export const airdropFetcherAptos: AirdropFetcher = {
  id: `${airdropStatics.id}-${NetworkId.aptos}`,
  networkId: NetworkId.aptos,
  executor: aptosExecutor,
};

export const fetcherAptos: Fetcher = airdropFetcherToFetcher(
  airdropFetcherAptos,
  platformId,
  airdropFetcherAptos.id,
  airdropStatics.claimEnd
);

export const airdropFetcherSui: AirdropFetcher = {
  id: `${airdropStatics.id}-${NetworkId.sui}`,
  networkId: NetworkId.sui,
  executor: suiExecutor,
};

export const fetcherSui: Fetcher = airdropFetcherToFetcher(
  airdropFetcherSui,
  platformId,
  airdropFetcherSui.id,
  airdropStatics.claimEnd
);

export const airdropFetcherEthereum: AirdropFetcher = {
  id: `${airdropStatics.id}-${NetworkId.ethereum}`,
  networkId: NetworkId.ethereum,
  executor: ethereumExecutor,
};

export const fetcherEthereum: Fetcher = airdropFetcherToFetcher(
  airdropFetcherEthereum,
  platformId,
  airdropFetcherEthereum.id,
  airdropStatics.claimEnd
);
