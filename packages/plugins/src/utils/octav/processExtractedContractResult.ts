import { LoggingContext, LogManager } from '@sonarwatch/portfolio-core';

export const processExtractedContractResult = <T>(
  result: T,
  functionName: string,
  logCtx: LoggingContext
): T | undefined => {
  if (!result) {
    LogManager.getLogger().debug(
      { ...logCtx, functionName, result },
      `Call to ${functionName} returned a falsy result; bailing out`
    );
    return undefined;
  }

  return result;
};
