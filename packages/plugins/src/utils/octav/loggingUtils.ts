import { LoggingContext } from "@sonarwatch/portfolio-core";

/**
 * Logs a message with structured context information only when OCTAV_VERBOSE_LOGGING is enabled.
 * The below solution is not as fancy as supporting logger injection or eventing, but I really wanted
 * to get logging working quickly while I was working on protocol integrations.
 *
 * Ref: https://octavfi.slack.com/archives/C08KX01HLMS/p1743515897984209?thread_ts=1743511676.283229&cid=C08KX01HLMS
 */
export const verboseLog = (logCtx: LoggingContext, msg: string): void => {
  if (process.env['OCTAV_VERBOSE_LOGGING'] === 'true') {
    // eslint-disable-next-line no-console
    console.log(msg, logCtx);
  }
};
