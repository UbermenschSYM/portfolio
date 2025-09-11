import {
  Abi,
  AbiStateMutability,
  ContractFunctionName,
  PublicClient,
  ReadContractParameters,
  ReadContractReturnType,
} from 'viem';
import { LogManager } from '@sonarwatch/portfolio-core';
import { processExtractedContractResult } from './processExtractedContractResult';
import { AbiCallsContext } from './types/abiCallsContext';

export const wrapReadContractCall = async <
  const TAbi extends Abi | readonly unknown[],
  TFunctionName extends ContractFunctionName<TAbi, AbiStateMutability>
>(
  client: PublicClient,
  readContractParams: ReadContractParameters<TAbi, TFunctionName>,
  /**
   * We don't want to accept the functionName here because it's already in the readContractParams.
   * This will avoid copy-pasta issues
   */
  params: Omit<AbiCallsContext, 'functionName'>
): Promise<ReadContractReturnType<TAbi, TFunctionName> | undefined> => {
  const { functionName } = readContractParams;
  const logCtx = {
    ...params.logCtx,
    fn: `${params.logCtx.fn}::${functionName}::wrapReadContractCall`,
  };

  const logger = LogManager.getLogger();
  logger.debug(
    { ...logCtx, readContractParams },
    `Calling readContract() for ${functionName}`
  );
  const result = await client.readContract(readContractParams);

  logger.debug(
    { ...logCtx, functionName, result },
    `Call to ${functionName} completed`
  );

  return processExtractedContractResult(result, functionName, logCtx);
};
