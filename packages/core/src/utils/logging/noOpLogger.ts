import { Logger, LoggingContext } from './logger';

/**
 * A null object implementation of the Logger interface.
 * This logger does nothing when its methods are called.
 * 
 * This implementation follows the Null Object Pattern, which allows us to:
 * 1. Avoid null checks throughout the codebase
 * 2. Provide a safe default behavior
 * 3. Maintain the contract of the Logger interface
 */
export class NoOpLogger implements Logger {
  debug(_ctx: LoggingContext, _message: string): void {
    // No operation
  }

  info(_ctx: LoggingContext, _message: string): void {
    // No operation
  }

  warn(_ctx: LoggingContext, _message: string): void {
    // No operation
  }

  error(_ctx: LoggingContext, _message: string): void {
    // No operation
  }
} 
