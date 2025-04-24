import { gql, request } from 'graphql-request';
import { getAddress } from 'viem';
import { STAKEWISE_SUBGRAPH_URL } from './constants';
import {
  LeverageStrategyPosition,
  StakewiseGraphVault,
  StakewiseVaultResponse,
} from './types';

export async function getStakewiseVaults(): Promise<StakewiseGraphVault[]> {
  const query = gql`
    query GetVaults($skip: Int!) {
      vaults(
        first: 100
        skip: $skip
        orderBy: totalAssets
        orderDirection: desc
        where: { totalAssets_gt: "1000000000000000", isOsTokenEnabled: true }
      ) {
        id
        displayName
      }
    }
  `;

  const allVaults: StakewiseVaultResponse[] = [];
  let skip = 0;
  let hasMore = true;

  try {
    while (hasMore) {
      const res = await request<{ vaults: StakewiseVaultResponse[] }>(
        STAKEWISE_SUBGRAPH_URL,
        query,
        { skip }
      );

      const batch = res.vaults;
      allVaults.push(...batch);
      skip += 100;
      hasMore = batch.length === 100;
    }
    return allVaults.map((v) => ({
      address: getAddress(v.id),
      name: v.displayName,
    }));
  } catch (error: any) {
    const msg = 'Cannot get Stakewise vaults';
    console.error(msg, error);
    throw new Error(error.msg);
  }
}

export async function getStakewiseLeverageStrategyPositions(): Promise<
  LeverageStrategyPosition[]
> {
  const query = gql`
    query GetLeverageStrategyPositions($skip: Int!) {
      leverageStrategyPositions(first: 100, skip: $skip) {
        id
        osTokenShares
        user
        proxy
        vault {
          id
        }
      }
    }
  `;

  const allPositions: LeverageStrategyPosition[] = [];
  let skip = 0;
  let hasMore = true;

  try {
    while (hasMore) {
      const res = await request<{
        leverageStrategyPositions: LeverageStrategyPosition[];
      }>(STAKEWISE_SUBGRAPH_URL, query, { skip });

      const batch = res.leverageStrategyPositions;
      allPositions.push(...batch);
      skip += 100;
      hasMore = batch.length === 100;
    }

    return allPositions;
  } catch (error: any) {
    const msg = 'Cannot get Stakewise leverage strategy positions';
    console.error(msg, error);
    throw new Error(error.msg);
  }
}
