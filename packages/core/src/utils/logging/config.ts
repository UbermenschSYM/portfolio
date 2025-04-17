import { Logger } from './logger';
import { ConsoleLogger } from './ConsoleLogger';
import { NoOpLogger } from './NoOpLogger';

/**
 * Available logger types that can be configured via environment variables
 */
export type LoggerType = 'NoOpLogger' | 'ConsoleLogger';

/**
 * Singleton NoOpLogger instance used by LogManager.
 * This follows the Null Object Pattern and ensures we only create one instance.
 */
export const NO_OP_LOGGER = new NoOpLogger();

/**
 * Gets the default logger based on environment configuration
 * @returns The configured default logger instance
 */
export function getDefaultLogger(): Logger {
  const loggerType = process.env['DEFAULT_LOGGER'] as LoggerType | undefined;

  switch (loggerType) {
    case 'ConsoleLogger':
      return new ConsoleLogger();
    case 'NoOpLogger':
    default:
      return NO_OP_LOGGER;
  }
} 
