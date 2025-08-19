export function arraysEqual(
  a: number[] | Uint8Array,
  b: number[] | Uint8Array
): boolean {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}
