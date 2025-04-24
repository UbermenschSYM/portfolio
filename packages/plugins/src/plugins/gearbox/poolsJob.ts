import { Address } from 'viem';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import {
  CONTRACTS_REGISTER_ADDRESS,
  GEARBOX_V1_POOLS_PREFIX,
  GEARBOX_V3_POOLS_PREFIX,
  GearboxNetworkIdType,
  PLATFORM_ID,
} from './constants';
import { getEvmClient } from '../../utils/clients';
import { contractsRegistryABI, versionABI } from './abis';
import { getV1PoolsInfo } from './helpers/v1Pools';
import { getV3PoolsInfo } from './helpers/v3Pools';

// For some reason this pool is not in the registry, so we manually add it
const MISSING_POOL_ADDRESS: Address =
  '0xF5503D3D4bd254C2c17690EED523bcb2935Db6de';

export function poolsJob(networkId: GearboxNetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const pools = await client.readContract({
      abi: contractsRegistryABI,
      address: CONTRACTS_REGISTER_ADDRESS,
      functionName: 'getPools',
    });

    const versions = await client.multicall({
      contracts: pools.map((address) => ({
        address,
        abi: versionABI,
        functionName: 'version',
      })),
    });

    const poolVersions = pools
      .map((address, i) => {
        const call = versions[i];
        return {
          address,
          version: !call.error ? call.result.toString() : undefined,
        };
      })
      .filter(
        (entry): entry is { address: Address; version: string } =>
          entry.version !== undefined
      );

    /* 
      There are no V2 Pools.
      V1 pools are used for the Liquidity Pools positions
      V3 pools are used for the Yield positions
    */
    const v1Pools = poolVersions
      .filter((entry) => entry.version?.startsWith('1'))
      .map(({ address }) => address);
    const v3Pools = [
      ...poolVersions
        .filter((entry) => entry.version?.startsWith('3'))
        .map(({ address }) => address),
      MISSING_POOL_ADDRESS,
    ];

    const v1PoolsWithInfo = await getV1PoolsInfo(client, v1Pools);
    const v3PoolsWithInfo = await getV3PoolsInfo(client, v3Pools);

    await Promise.all([
      cache.setItem(GEARBOX_V1_POOLS_PREFIX, v1PoolsWithInfo, {
        prefix: GEARBOX_V1_POOLS_PREFIX,
        networkId,
      }),
      cache.setItem(GEARBOX_V3_POOLS_PREFIX, v3PoolsWithInfo, {
        prefix: GEARBOX_V3_POOLS_PREFIX,
        networkId,
      }),
    ]);
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-pools`,
    executor,
    labels: ['normal'],
  };
}
