import { Logger } from './logger';
import { NoOpLogger } from './NoOpLogger';

/**
 * Singleton NoOpLogger instance available in LogManager.
 */
const NO_OP_LOGGER = new NoOpLogger();

/**
 * By default, we use the NoOpLogger, which does nothing.
 */
const DEFAULT_LOGGER = NO_OP_LOGGER;

/**
 * Singleton manager for the logging system.
 * 
 * The LogManager is implemented as a singleton (as opposed to static methods) for several reasons:
 * 1. It allows for better testability through dependency injection
 * 2. It provides a clear lifecycle for the logger instance
 * 3. It enables future extensibility (e.g., adding state or configuration)
 * 4. It follows the principle of least surprise by providing a consistent instance
 * 
 * The manager uses the Null Object Pattern by default, initializing with a NoOpLogger.
 * This eliminates the need for null checks throughout the codebase while maintaining
 * the contract of the Logger interface.
 */
export class LogManager {
  private static instance: LogManager;
  private logger: Logger;

  // Private constructor to enforce singleton pattern
  private constructor() {
    // Initialize with DEFAULT_LOGGER to always have a logger instance (and avoid null checks)
    this.logger = DEFAULT_LOGGER;
  }

  /**
   * Gets the singleton instance of LogManager
   * @returns The singleton instance of LogManager
   */
  private static getInstance(): LogManager {
    if (!LogManager.instance) {
      LogManager.instance = new LogManager();
    }
    return LogManager.instance;
  }

  /**
   * Sets the logger instance to use
   * @param logger The logger implementation to use
   */
  public static useLogger(logger: Logger): void {
    LogManager.getInstance().logger = logger;
  }

  /**
   * Gets the current logger instance
   * @returns The current logger instance (never null)
   */
  public static getLogger(): Logger {
    return LogManager.getInstance().logger;
  }

  /**
   * Disables logging by reverting to NoOpLogger
   */
  public static disableLogging(): void {
    LogManager.getInstance().logger = NO_OP_LOGGER;
  }
} 