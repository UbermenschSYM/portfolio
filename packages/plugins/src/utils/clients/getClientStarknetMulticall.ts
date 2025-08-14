import { ContractBatchProvider } from '@argent/x-multicall';

import { getClientStarknet } from './index';

export const STARKNET_MULTICALL_BATCH_SIZE = 100;

/**
 * Warning: if one call fails, the whole batch will fail
 * Since it uses dataloader under the hood, make sure parallel calls are made to
 * the same size as STARKNET_MULTICALL_BATCH_SIZE
 */
export default function getClientStarknetMulticall(): ContractBatchProvider {
  const starknetClient = getClientStarknet();
  const contractBatchProvider = new ContractBatchProvider(
    starknetClient,
    undefined,
    {
      batchInterval: 500,
      maxBatchSize: STARKNET_MULTICALL_BATCH_SIZE,
    }
  );

  return contractBatchProvider;
}
