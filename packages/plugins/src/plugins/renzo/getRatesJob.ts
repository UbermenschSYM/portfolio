import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { zeroBigInt } from '../../utils/misc/constants';
import { getRateAbi } from './abis';
import { RenzoNetworkConfig } from './types';
import { Cache } from '../../Cache';
import { platformId } from './constants';
import { isSuccessful } from '../../utils/octav/isSuccessful';

export function getRatesJob(config: RenzoNetworkConfig): Job {
  const { networkId, stakedContracts } = config;
  const executor: JobExecutor = async (cache: Cache) => {
    const client = getEvmClient(networkId);

    const contractsWithRates = stakedContracts
      .filter((contract) => contract.hasExchangeRate)
      .map((contract) => contract.address);

    const rateInputs = contractsWithRates.map((address) => ({
      address,
      abi: getRateAbi,
      functionName: 'getRate',
    }));

    const rateResults = await client.multicall({ contracts: rateInputs });

    for (let i = 0; i < rateResults.length; i++) {
      const result = rateResults[i];

      if (
        !isSuccessful(result) ||
        !result.result ||
        result.result === zeroBigInt
      )
        continue;

      const address = contractsWithRates[i];
      await cache.setItem(`${address}-rate`, result.result.toString(), {
        prefix: platformId,
        networkId,
      });
    }
  };

  return {
    executor,
    id: `${platformId}-${networkId}-rates`,
    labels: ['normal'],
  };
}
