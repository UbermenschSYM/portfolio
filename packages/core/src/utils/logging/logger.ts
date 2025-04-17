/**
 * A logging context is a record of key-value pairs that can be used to add additional context to a log message.
 * The only required key is `fn`, which is the name of the function that is logging the message.
 */
export interface LoggingContext {
  fn: string;
  [key: string]: unknown;
}

/**
 * Logger interface that allows for logging with context; it has been duplicated from
 * https://github.com/Octav-Labs/octav-server/blob/bde46b6da96249620771e2c4ec4c863597d6e3e7/src/utils/logger.ts
 * and enforces the use of context for logging.
 *
 * As opposed to file that has been duplicated, this file only defines an interface that the modules can use to log messages.
 */
export interface Logger {
  debug(ctx: LoggingContext, message: string): void;
  info(ctx: LoggingContext, message: string): void;
  warn(ctx: LoggingContext, message: string): void;
  error(ctx: LoggingContext, message: string): void;
}
