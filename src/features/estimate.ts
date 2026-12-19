export type Reading = { at: number; kind: string; level: number | null };

export function estimate(rows: Reading[], now: number) {
  let start: Reading | undefined, end: Reading | undefined, drops = 0;
  for (const row of rows) {
    if (row.kind !== 'battery' || row.level == null || row.level < 0 || row.level > 100) {
      start = end = undefined;
      drops = 0;
      continue;
    }
    if (!end || row.at - end.at > 3600000 || row.at <= end.at || row.level > end.level!) {
      start = row;
      drops = 0;
    } else if (row.level < end.level!) drops++;
    end = row;
  }
  if (!start || !end || drops < 2 || now < end.at || now - end.at > 1800000) return;
  const hours = (end.at - start.at) / 3600000;
  if (hours < 0.5 || start.level! - end.level! < 5) return;
  const rate = (start.level! - end.level!) / hours;
  return { rate, minutes: Math.round(60 * end.level! / rate), confidence: drops >= 5 && hours >= 2 ? 'Higher' : 'Limited' };
}
