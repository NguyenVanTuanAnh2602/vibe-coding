import { describe, expect, it } from 'vitest';
import { countAvailableCrews, type CrewCommitment } from './crew-capacity';

const vn = (hhmm: string) => new Date(`2027-02-15T${hhmm}:00+07:00`);
const busy = (start: string, end: string, crewId: string | null = null): CrewCommitment => ({
  startAt: vn(start),
  endAt: vn(end),
  crewId,
});
const CREWS = ['crew-1', 'crew-2'];

describe('countAvailableCrews', () => {
  it('counts free crews, ignoring work that only touches the window', () => {
    expect(countAvailableCrews(busy('07:00', '11:00'), CREWS, [])).toBe(2);
    expect(countAvailableCrews(busy('07:00', '11:00'), CREWS, [busy('11:00', '15:00')])).toBe(2);
    expect(countAvailableCrews(busy('07:00', '11:00'), CREWS, [busy('09:00', '13:00')])).toBe(1);
    expect(countAvailableCrews(busy('07:00', '11:00'), [], [])).toBe(0);
  });

  it('refuses when every moment has a spare crew but no crew is free throughout', () => {
    const work = [busy('08:00', '10:00', 'crew-1'), busy('12:00', '14:00', 'crew-2')];
    expect(countAvailableCrews(busy('09:00', '13:00'), CREWS, work)).toBe(0);
  });

  it('accepts the same hours while the existing bookings can still share one crew', () => {
    const work = [busy('08:00', '10:00'), busy('12:00', '14:00')];
    expect(countAvailableCrews(busy('09:00', '13:00'), CREWS, work)).toBe(1);
  });

  it('keeps a crew for unassigned bookings that only one crew can still do', () => {
    // Crew 2 is taken 12-14, so the unassigned 11-13 booking needs crew 1
    const work = [busy('11:00', '13:00'), busy('12:00', '14:00', 'crew-2')];
    expect(countAvailableCrews(busy('08:00', '11:30'), CREWS, work)).toBe(1);
    expect(
      countAvailableCrews(busy('08:00', '11:30'), CREWS, [
        ...work,
        busy('08:00', '09:00', 'crew-2'),
      ]),
    ).toBe(0);
  });

  it('counts a crew once when its block overlaps its own booking', () => {
    const work = [busy('08:00', '10:00', 'crew-1'), busy('09:00', '11:00', 'crew-1')];
    expect(countAvailableCrews(busy('08:00', '11:00'), CREWS, work)).toBe(1);
  });

  it('agrees with trying every assignment, and stays fast on a crowded day', () => {
    let seed = 7;
    const rand = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    const at = (hour: number) => new Date(vn('00:00').getTime() + hour * 3_600_000);
    const overlap = (a: CrewCommitment, b: CrewCommitment) =>
      a.startAt < b.endAt && b.startAt < a.endAt;
    const bruteForce = (placed: CrewCommitment[], rest: CrewCommitment[]): boolean => {
      const [next, ...others] = rest;
      if (!next) return true;
      return CREWS.some(
        (crewId) =>
          !placed.some((p) => p.crewId === crewId && overlap(p, next)) &&
          bruteForce([...placed, { ...next, crewId }], others),
      );
    };
    const random = (crewId: string | null): CrewCommitment => {
      const start = rand(12);
      return { startAt: at(start), endAt: at(start + 1 + rand(5)), crewId };
    };

    for (let round = 0; round < 500; round += 1) {
      const work = Array.from({ length: rand(6) }, () =>
        random([null, null, 'crew-1', 'crew-2'][rand(4)]!),
      );
      const window = random(null);
      const fixed = work.filter((w) => w.crewId);
      const flexible = work.filter((w) => !w.crewId);
      expect(countAvailableCrews(window, CREWS, work) > 0).toBe(
        bruteForce(fixed, [...flexible, window]),
      );
    }

    const crews = Array.from({ length: 10 }, (_, i) => `crew-${i}`);
    const crowded = Array.from({ length: 45 }, (_, i) =>
      random(i % 3 === 0 ? crews[rand(10)]! : null),
    );
    const startedAt = performance.now();
    countAvailableCrews(random(null), crews, crowded);
    expect(performance.now() - startedAt).toBeLessThan(2000);
  });
});
