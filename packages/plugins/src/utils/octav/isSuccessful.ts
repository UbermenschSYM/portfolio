import { MulticallResult } from 'viem';

/**
 * Type guard function that checks if a response object has a successful status.
 *
 * @template T - The type of the result in a successful response.
 * @param res - The response object to check.
 * @param res.status - The status of the response, either 'success' or 'failure'.
 * @param res.result - The result data (present only in successful responses).
 * @param res.error - The error information (present only in failure responses).
 *
 * @returns A type predicate indicating whether the response is successful.
 * If true, TypeScript will narrow the type to include the result property.
 */
export function isSuccessful<T>(
  res: MulticallResult<T>
): res is { status: 'success'; result: T } {
  return res.status === 'success';
}
