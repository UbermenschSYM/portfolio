import { Logger, LogManager } from '@sonarwatch/portfolio-core';

export function initializeLogger(logger: Logger) {
  LogManager.setLogger(logger);
}
