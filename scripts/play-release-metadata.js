/**
 * Keep a verified release when the public store response is stale or gives no
 * numeric version (for example, "Varies with device").
 */
export function canRefreshReleaseMetadata(current, incoming) {
  const numericVersion = /^(?:\d+\.)+\d+$/;
  if (!numericVersion.test(String(current))) return true;
  if (!numericVersion.test(String(incoming))) return false;

  const left = String(current).split('.');
  const right = String(incoming).split('.');
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const currentPart = BigInt(left[i] ?? '0');
    const incomingPart = BigInt(right[i] ?? '0');
    if (incomingPart !== currentPart) return incomingPart > currentPart;
  }
  return true;
}
