import { NetworkId, networksAsArray } from '@sonarwatch/portfolio-core';
import { Job } from '../../Job';
import { Fetcher } from '../../Fetcher';

// import jobGenerator from './jobGenerator';
import aptosFetcher from './fetchers/aptos';
import suiFetcher from './fetchers/sui';
import suiNftsFetcher from './fetchers/sui-nfts';
import seiFetcher from './fetchers/sei';
import bitcoinFetcher from './fetchers/bitcoin';
import solanaNativeFetcher from './fetchers/solana-native';
import solanaTokens from './fetchers/solana';
import starknetFetcher from './fetchers/starknet';
import { fetchers as evmFetchers } from './fetchers/evms';
import getTokenListsJob from './getTokenListsJob';

import solanaSimpleFetcher from './fetchers/solana-simple';
import jobGeneratorDefillama from './jobGeneratorDefillama';
import jobGenerator from './jobGenerator';

/**
 * Only either use coingecko or defillama, not both.
 */
export const jobs: Job[] = [
  // using coingecko
  // jobGenerator(NetworkId.bitcoin),
  // jobGenerator(NetworkId.aptos),
  // jobGenerator(NetworkId.solana),
  // jobGenerator(NetworkId.ethereum),
  // jobGenerator(NetworkId.avalanche),
  // jobGenerator(NetworkId.polygon),
  // jobGenerator(NetworkId.sui),
  // jobGenerator(NetworkId.sei),

  // TODO: Replace with jobGeneratorDefillama once token prices are fixed (e.g plume price)
  // jobGenerator(NetworkId.plume),
  // jobGenerator(NetworkId.bnb),
  // jobGenerator(NetworkId.fraxtal),

  // using defillama and fallback to coingecko
  jobGeneratorDefillama(NetworkId.aptos),
  jobGeneratorDefillama(NetworkId.arbitrum),
  jobGeneratorDefillama(NetworkId.avalanche),
  jobGeneratorDefillama(NetworkId.base),
  jobGeneratorDefillama(NetworkId.bitcoin),
  jobGeneratorDefillama(NetworkId.bnb),
  jobGeneratorDefillama(NetworkId.ethereum),
  jobGeneratorDefillama(NetworkId.fraxtal),
  jobGeneratorDefillama(NetworkId.hyperevm),
  jobGeneratorDefillama(NetworkId.plume),
  jobGeneratorDefillama(NetworkId.polygon),
  jobGeneratorDefillama(NetworkId.sei),
  jobGeneratorDefillama(NetworkId.solana, true),
  jobGeneratorDefillama(NetworkId.starknet),
  jobGeneratorDefillama(NetworkId.sui),
  ...networksAsArray.map((network) => getTokenListsJob(network.id)),
];

export const fetchers: Fetcher[] = [
  aptosFetcher,
  solanaNativeFetcher,
  solanaTokens,
  suiFetcher,
  suiNftsFetcher,
  seiFetcher,
  bitcoinFetcher,
  starknetFetcher,
  ...evmFetchers,
];

export { solanaSimpleFetcher };
