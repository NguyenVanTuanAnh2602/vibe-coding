import { intervalsOverlap, type TimeInterval } from './sweep-line.engine';

export interface CrewCommitment extends TimeInterval {
  /** Crew that must do this work, or null when any crew can still take it. */
  crewId: string | null;
}

/**
 * How many more bookings with the given window can be accepted, such that every booking
 * (existing and new) still gets ONE crew that is free for its whole window.
 *
 * Counting busy crews at each instant is not enough: with crew 1 busy 08-10 and crew 2 busy 12-14,
 * only one crew is ever busy, yet nobody can cover 09-13.
 */
export function countAvailableCrews(
  window: TimeInterval,
  crewIds: readonly string[],
  commitments: readonly CrewCommitment[],
): number {
  const fixedByCrew = crewIds.map((id) => commitments.filter((c) => c.crewId === id));
  const flexible = commitments.filter((c) => c.crewId === null);

  let count = 0;
  while (
    count < crewIds.length &&
    canAssignAll(fixedByCrew, [...flexible, ...Array<TimeInterval>(count + 1).fill(window)])
  ) {
    count += 1;
  }
  return count;
}

/** Backtracking over bookings by start time; states already proven impossible are not retried. */
function canAssignAll(
  fixedByCrew: ReadonlyArray<readonly TimeInterval[]>,
  flexible: readonly TimeInterval[],
): boolean {
  const queue = [...flexible].sort((a, b) => a.startAt.getTime() - b.startAt.getTime());
  const deadEnds = new Set<string>();

  const place = (index: number, busyUntil: readonly number[]): boolean => {
    const next = queue[index];
    if (!next) return true;
    const start = next.startAt.getTime();

    // Crews with the same remaining schedule are interchangeable, so only one of them is tried
    const crewKeys = fixedByCrew.map((fixed, crew) => {
      const upcoming = fixed
        .filter((f) => f.endAt.getTime() > start)
        .map((f) => `${f.startAt.getTime()}-${f.endAt.getTime()}`)
        .sort();
      return `${Math.max(busyUntil[crew] ?? 0, start)}|${upcoming.join(',')}`;
    });
    const state = `${index}#${[...crewKeys].sort().join(';')}`;
    if (deadEnds.has(state)) return false;

    const fits = fixedByCrew.some(
      (fixed, crew) =>
        crewKeys.indexOf(crewKeys[crew]!) === crew &&
        (busyUntil[crew] ?? 0) <= start &&
        !fixed.some((f) => intervalsOverlap(f, next)) &&
        place(
          index + 1,
          busyUntil.map((until, i) => (i === crew ? next.endAt.getTime() : until)),
        ),
    );
    if (!fits) deadEnds.add(state);
    return fits;
  };

  return place(0, fixedByCrew.map(() => 0));
}
