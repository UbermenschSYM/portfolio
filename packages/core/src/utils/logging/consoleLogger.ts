import { Logger, LoggingContext } from './logger';

/**
 * Default console-based implementation of the Logger interface.
 * Maps all Logger methods to their console.* equivalents.
 */
export class ConsoleLogger implements Logger {
  // eslint-disable-next-line class-methods-use-this
  debug(ctx: LoggingContext, message: string): void {
    // eslint-disable-next-line no-console
    console.debug(`[${ctx.fn}] ${message}`, ctx);
  }

  // eslint-disable-next-line class-methods-use-this
  info(ctx: LoggingContext, message: string): void {
    // eslint-disable-next-line no-console
    console.info(`[${ctx.fn}] ${message}`, ctx);
  }

  // eslint-disable-next-line class-methods-use-this
  warn(ctx: LoggingContext, message: string): void {
    // eslint-disable-next-line no-console
    console.warn(`[${ctx.fn}] ${message}`, ctx);
  }

  // eslint-disable-next-line class-methods-use-this
  error(ctx: LoggingContext, message: string): void {
    // eslint-disable-next-line no-console
    console.error(`[${ctx.fn}] ${message}`, ctx);
  }
}
