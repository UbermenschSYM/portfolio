import { LogManager } from '@sonarwatch/portfolio-core';
import {
  ContractFunctionConfig,
  MulticallReturnType,
  PublicClient,
} from 'viem';

export const executeAndSplitMulticall = async <
  TContracts extends ContractFunctionConfig[]
>(
  client: PublicClient,
  contracts: readonly [...TContracts]
): Promise<
  [MulticallReturnType<TContracts>, MulticallReturnType<TContracts>]
> => {
  const results = await client.multicall({
    contracts: [...contracts] as TContracts,
  });

  const evenIndexed = results.filter(
    (_, i) => i % 2 === 0
  ) as MulticallReturnType<TContracts>;
  const oddIndexed = results.filter(
    (_, i) => i % 2 === 1
  ) as MulticallReturnType<TContracts>;
  return [evenIndexed, oddIndexed];
};

/**
 * Executes grouped multicall requests and returns typed results by position.
 * Groups succeed/fail together and failed groups are filtered out.
 *
 * @template TResultTypes Expected return types for each position
 * @param client PublicClient instance
 * @param contractGroups Array of contract call groups
 * @returns Promise resolving to array of typed results per position
 * @throws Error if contract groups are inconsistent
 */
export const executeGroupedMulticall = async <
  TResultTypes extends unknown[] // Generic for expected return types per position
>(
  client: PublicClient,
  contractGroups: readonly (readonly ContractFunctionConfig[])[] // Input remains array of groups
): Promise<{ [K in keyof TResultTypes]: TResultTypes[K][] }> => {
  if (contractGroups.length === 0 || contractGroups[0]?.length === 0) {
    LogManager.getLogger().warn(
      {
        fn: 'executeGroupedMulticall',
      },
      'executeGroupedMulticall received an empty array of groups.'
    );
    // We need to return something matching the structure, even if empty.
    return [] as { [K in keyof TResultTypes]: TResultTypes[K][] };
  }

  const groupSize = contractGroups[0].length;

  const flatContracts: ContractFunctionConfig[] = [];
  for (let i = 0; i < contractGroups.length; i++) {
    const group = contractGroups[i];
    // Add stricter check for inconsistent group sizes
    if (group.length !== groupSize) {
      throw new Error(
        `executeGroupedMulticall encountered inconsistent group sizes. Expected ${groupSize}, but group at index ${i} has size ${group.length}. Aborting.`
      );
    }
    flatContracts.push(...group);
  }

  if (flatContracts.length === 0) {
    return Array.from({ length: groupSize }, () => []) as {
      [K in keyof TResultTypes]: TResultTypes[K][];
    };
  }

  const results = await client.multicall({
    contracts: flatContracts as any, // Cast needed as TContracts inference is complex here
  });

  // We use unknown[][] internally and cast at the end
  const resultArrays: unknown[][] = Array.from({ length: groupSize }, () => []);

  for (let i = 0; i < results.length; i += groupSize) {
    const groupResults = results.slice(i, i + groupSize);

    // Check if all results in the group were successful
    const allSuccessful = groupResults.every((res) => res.status === 'success');

    if (allSuccessful) {
      for (let j = 0; j < groupSize; j++) {
        resultArrays[j].push(groupResults[j].result);
      }
    }
  }

  return resultArrays as { [K in keyof TResultTypes]: TResultTypes[K][] };
};
