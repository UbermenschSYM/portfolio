import { Job, JobExecutor } from '../../Job';
import { getEvmClient } from '../../utils/clients';
import { zeroBigInt } from '../../utils/misc/constants';
import { MulticallIO } from '../../utils/octav/types/multicallIO';
import { getRateAbi } from './abis';
import { RenzoNetworkConfig } from './types';
import { Cache } from '../../Cache';
import { platformId } from './constants';
import { networkId } from '../lido/constants';

type GetRateIO = MulticallIO<typeof getRateAbi, 'getRate'>;

export function getRatesJob(config: RenzoNetworkConfig): Job {
  const executor: JobExecutor = async (cache: Cache) => {
    const { networkId, stakedContracts } = config;
    const client = getEvmClient(networkId);

    const contractsWithRates = stakedContracts
      .filter((contract) => contract.hasExchangeRate)
      .map((contract) => contract.address);

    const rateInputs: GetRateIO['input'][] = contractsWithRates.map(
      (address) => ({
        address,
        abi: getRateAbi,
        functionName: 'getRate',
      })
    );

    const rateResults = await client.multicall({ contracts: rateInputs });

    for (let i = 0; i < rateResults.length; i++) {
      const result = rateResults[i];

      if (
        result.status === 'failure' ||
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
