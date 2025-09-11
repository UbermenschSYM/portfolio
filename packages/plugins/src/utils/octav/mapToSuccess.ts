import { MulticallResponse } from 'viem';

export function mapToSuccess<T>(results: MulticallResponse<T>[]): T[] {
  return results
    .filter(
      (res): res is { status: 'success'; result: T } => res.status === 'success'
    )
    .map((res) => res.result);
}
