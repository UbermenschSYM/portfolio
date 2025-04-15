import { Address, getAddress } from 'viem';
import { Cache } from '../../Cache';
import { Job } from '../../Job';
import { getDuneQueryResults } from './helper';
import {
  PLATFORM_ID,
  SUMMERFI_VAULTS_CACHE_KEY,
  DUNE_QUERY_ID_FOR_VAULTS,
} from './constants';
import { DuneRow } from './types';

const executor = async (cache: Cache) => {
  const queryResult = await getDuneQueryResults(DUNE_QUERY_ID_FOR_VAULTS);

  if (!queryResult?.result?.rows) {
    return;
  }

  const userVaultMap = (queryResult.result.rows as DuneRow[]).reduce<
    Record<Address, Address[]>
  >((acc, row) => {
    const normalizedUser = getAddress(row.user);
    if (!acc[normalizedUser]) {
      acc[normalizedUser] = [];
    }
    acc[normalizedUser].push(getAddress(row.vault_address));
    return acc;
  }, {});

  await cache.setItem(SUMMERFI_VAULTS_CACHE_KEY, userVaultMap, {
    prefix: PLATFORM_ID,
  });
};

export default function getSummerFiVaultsJob(): Job {
  return {
    id: `${PLATFORM_ID}-vaults`,
    executor,
    labels: ['normal'],
  };
}
