import { Address, ContractFunctionConfig } from 'viem';
import { Job, JobExecutor } from '../../Job';
import { Cache } from '../../Cache';
import {
  CONTRACTS_REGISTER_ADDRESS,
  GEARBOX_CREDIT_DATA_PREFIX,
  GearboxNetworkIdType,
  PLATFORM_ID,
} from './constants';
import { getEvmClient } from '../../utils/clients';
import {
  getCreditAccountsForManagers,
  getCreditManagersInfo,
} from './helpers/leveragedFarming';
import { contractsRegistryABI, versionABI } from './abis';

export function creditManagersJob(networkId: GearboxNetworkIdType): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const allCreditManagers = (await client.readContract({
      address: CONTRACTS_REGISTER_ADDRESS,
      abi: contractsRegistryABI,
      functionName: 'getCreditManagers',
    })) as Address[];

    const versions = await client.multicall({
      contracts: allCreditManagers.map<
        ContractFunctionConfig<typeof versionABI>
      >((creditManager) => ({
        abi: versionABI,
        address: creditManager,
        functionName: 'version',
      })),
    });

    const creditManagersWithVersions = allCreditManagers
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

    /**
     * After talking with the gearbox team there are no active positions
     * for V1 or V2 and it is not possible to open a new position at these versions
     * We can safely ignore all credit managers lower than V3
     *
     * Can use this link to inspect gearbox users:
     * https://charts.gearbox.fi/accounts?chain=1
     */
    const v3CreditManagers = creditManagersWithVersions
      .filter((entry) => entry.version?.startsWith('3'))
      .map(({ address }) => address);

    const creditManagersWithInfo = await getCreditManagersInfo(
      v3CreditManagers,
      networkId
    );

    /**
     * This logic is in the job, not the fetcher, which means new user positions might be missed
     * until the job runs again. The query is expensive, so moving it out of the fetcher reduces
     * runtime cost at the expense of real-time coverage. It’s a trade-off between accuracy and performance.
     */
    const creditData = await getCreditAccountsForManagers(
      creditManagersWithInfo,
      networkId
    );

    await cache.setItem(GEARBOX_CREDIT_DATA_PREFIX, creditData, {
      prefix: GEARBOX_CREDIT_DATA_PREFIX,
      networkId,
    });
  };

  return {
    id: `${PLATFORM_ID}-${networkId}-credit-managers`,
    executor,
    labels: ['normal'],
  };
}
