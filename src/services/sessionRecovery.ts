// Parallel requests can fail together. Only the first matching response should
// reload the page, and a response from a previous login must leave a new one alone.
export function discardRejectedSession(
  storage: Pick<Storage, 'getItem' | 'removeItem'>,
  key: string,
  rejected: string | undefined,
  current: unknown,
): boolean {
  if (!rejected || current !== rejected || storage.getItem(key) !== rejected) {
    return false;
  }
  storage.removeItem(key);
  return true;
}
