# Logging System

The logging system provides a flexible way to handle logging in the SonarWatch portfolio packages. It's designed to be:
- Opt-in: Uses NoOpLogger by default (no logging)
- Extensible: Easy to bring your own logger
- Consistent: Uses a common interface across all packages
- Safe: No null checks required (implements Null Object Pattern)
- Configurable: Can be configured via environment variables

## Usage

### Basic Usage

By default, no logging is enabled (NoOpLogger is used). To enable logging with the built-in console logger:

```typescript
import { LogManager, ConsoleLogger } from '@sonarwatch/portfolio-core/utils/logging';

// Enable console logging
LogManager.setLogger(new ConsoleLogger());

// Get the logger instance
const logger = LogManager.getLogger();

// Use the logger
logger.info({ fn: 'myFunction' }, 'Hello world!');
```

### Environment Configuration

You can configure the default logger using the `DEFAULT_LOGGER` environment variable:

```bash
# Use ConsoleLogger by default
DEFAULT_LOGGER=ConsoleLogger

# Use NoOpLogger by default (default behavior)
DEFAULT_LOGGER=NoOpLogger
```

### Bring Your Own Logger

You can implement your own logger by implementing the `Logger` interface:

```typescript
import { Logger, LoggingContext } from '@sonarwatch/portfolio-core/utils/logger';

class MyCustomLogger implements Logger {
  debug(ctx: LoggingContext, message: string): void {
    // Your implementation
  }

  info(ctx: LoggingContext, message: string): void {
    // Your implementation
  }

  warn(ctx: LoggingContext, message: string): void {
    // Your implementation
  }

  error(ctx: LoggingContext, message: string): void {
    // Your implementation
  }
}

// Use your custom logger
LogManager.setLogger(new MyCustomLogger());
```

### Disabling Logging

To disable logging (revert to NoOpLogger):

```typescript
LogManager.disableLogging();
```

## Best Practices

1. No need to check if the logger exists - it's always available:
   ```typescript
   const logger = LogManager.getLogger();
   logger.info({ fn: 'myFunction' }, 'Message');
   ```

2. Include the function name in the context:
   ```typescript
   logger.info({ fn: 'myFunction' }, 'Message');
   ```

3. Add relevant context data:
   ```typescript
   logger.info({ 
     fn: 'myFunction',
     userId: '123',
     action: 'create'
   }, 'User created');
   ```

## Implementation Details

The logging system consists of:

- `Logger` interface: Defines the contract for logging implementations
- `LogManager`: Singleton that manages the logger instance
- `ConsoleLogger`: Default console-based implementation
- `NoOpLogger`: Null object implementation that does nothing and allows to disable logging

The system is designed to be lightweight and flexible, allowing projects to choose their own logging strategy while maintaining consistency across the codebase. `NoOpLogger` allows all the `core` and `plugins` modules to add logging in their flow with confidence.

The default logger can be configured using the `DEFAULT_LOGGER` environment variable, making it easy to enable logging in development environments without changing code.
