/**
 * The new timestamp for a "favorite" or "try later" flag: unchanged when the
 * caller does not mention it, kept when it is already set, and cleared on false.
 */
export function nextFlagTimestamp(requested: boolean | undefined, current: Date | null, now: Date) {
  if (requested === undefined) return current;
  return requested ? (current ?? now) : null;
}
