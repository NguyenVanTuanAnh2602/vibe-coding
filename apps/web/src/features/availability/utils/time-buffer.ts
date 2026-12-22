export function addMinutesToTimeHHmm(hhmm: string, deltaMinutes: number): {
  hhmm: string;
  dayShift: number;
} {
  const [hStr, mStr] = hhmm.split(':');
  const total = Number(hStr) * 60 + Number(mStr) + deltaMinutes;
  const dayShift = Math.floor(total / 1440);
  const normalized = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
  const mm = String(normalized % 60).padStart(2, '0');
  return { hhmm: `${hh}:${mm}`, dayShift };
}

export function buildIsoWithVnOffset(dateStr: string, hhmm: string): string {
  return `${dateStr}T${hhmm}:00+07:00`;
}

export function generateTimeOptions(
  openTime = '05:00',
  closeTime = '23:00',
  stepMinutes = 30,
): string[] {
  const [oh, om] = openTime.split(':').map(Number);
  const [ch, cm] = closeTime.split(':').map(Number);
  const start = (oh ?? 5) * 60 + (om ?? 0);
  const end = (ch ?? 23) * 60 + (cm ?? 0);
  const options: string[] = [];
  for (let m = start; m <= end; m += stepMinutes) {
    const h = String(Math.floor(m / 60)).padStart(2, '0');
    const min = String(m % 60).padStart(2, '0');
    options.push(`${h}:${min}`);
  }
  return options;
}

export function computeDurationMinutes(startHHmm: string, endHHmm: string): number {
  const [sh, sm] = startHHmm.split(':').map(Number);
  const [eh, em] = endHHmm.split(':').map(Number);
  return (eh ?? 0) * 60 + (em ?? 0) - ((sh ?? 0) * 60 + (sm ?? 0));
}
