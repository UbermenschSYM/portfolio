import { DuneClient } from '@duneanalytics/client-sdk';
import { Address } from 'viem';
import { PLATFORM_ID, SUMMERFI_VAULTS_CACHE_KEY } from './constants';
import { Cache } from '../../Cache';

export async function getDuneQueryResults(queryId: number) {
  // Note: Currently only used for Spark, if used for much more, we might need to create a new api key
  // in order to not go over the 2.5k limit/month
  const client = new DuneClient(process.env['DUNE_API_KEY'] || '');
  const queryResult = await client.getLatestResult({ queryId });
  return queryResult;
}
export async function getSummerFiVaultsForAddress(
  ownerAddress: Address,
  cache: Cache
): Promise<Address[]> {
  const vaults = await cache.getItem<Record<Address, Address[]>>(
    SUMMERFI_VAULTS_CACHE_KEY,
    {
      prefix: PLATFORM_ID,
    }
  );

  if (!vaults || !vaults[ownerAddress]) return [];

  return vaults[ownerAddress];
}
