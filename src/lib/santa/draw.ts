/**
 * Secret Santa draw: assigns every participant a recipient so that
 *  - nobody gives to themselves,
 *  - everybody gives exactly once and receives exactly once,
 *  - excluded pairs (e.g. a couple) are never drawn for each other,
 *    in either direction.
 *
 * Pure function: no database, `random` is injectable, so it's easy to test.
 *
 * Algorithm: randomized backtracking. Givers with the fewest allowed
 * recipients go first ("most constrained first"), which keeps the search
 * tiny for real games. A step limit guards against pathological inputs.
 *
 * Returns a map giverId -> recipientId, or null when no valid draw exists.
 */
export function drawAssignments(
  participantIds: string[],
  exclusions: ReadonlyArray<readonly [string, string]> = [],
  random: () => number = Math.random,
): Map<string, string> | null {
  const ids = [...new Set(participantIds)];
  if (ids.length < 2) return null;

  const forbidden = new Map(ids.map((id) => [id, new Set([id])]));
  for (const [a, b] of exclusions) {
    forbidden.get(a)?.add(b);
    forbidden.get(b)?.add(a);
  }

  const options = new Map(
    ids.map((giver) => [
      giver,
      ids.filter((recipient) => !forbidden.get(giver)!.has(recipient)),
    ]),
  );
  // Shuffle first so equally constrained givers come in random order.
  const givers = shuffle(ids, random).sort(
    (a, b) => options.get(a)!.length - options.get(b)!.length,
  );

  const result = new Map<string, string>();
  const taken = new Set<string>();
  let steps = 0;
  const MAX_STEPS = 200_000;

  function assign(index: number): boolean {
    if (index === givers.length) return true;
    if (++steps > MAX_STEPS) return false;
    const giver = givers[index];
    for (const recipient of shuffle(options.get(giver)!, random)) {
      if (taken.has(recipient)) continue;
      taken.add(recipient);
      result.set(giver, recipient);
      if (assign(index + 1)) return true;
      taken.delete(recipient);
      result.delete(giver);
    }
    return false;
  }

  return assign(0) ? result : null;
}

/** Fisher–Yates shuffle (returns a new array). */
function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
