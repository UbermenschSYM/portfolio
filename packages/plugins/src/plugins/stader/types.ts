import { LoggingContext } from '@sonarwatch/portfolio-core';
import { ElementRegistry } from '../../utils/elementbuilder/ElementRegistry';

export type StaderFetcherParams = {
  elementRegistry: ElementRegistry;
  logCtx: LoggingContext;
};
