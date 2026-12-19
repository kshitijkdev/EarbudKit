export type Reading = { at: number; kind: string; level: number | null };

export function estimate(rows: Reading[], now: number) {
  let start: Reading | undefined,
    end: Reading | undefined,
    drops = 0;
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
  return {
    rate,
    minutes: Math.round((60 * end.level!) / rate),
    confidence: drops >= 5 && hours >= 2 ? 'Higher' : 'Limited',
  };
}

export function trends(rows: Reading[]) {
  const rates: number[] = [];
  let run: Reading[] = [];
  const finish = () => {
    if (!run.length) return;
    const result = estimate(run, run[run.length - 1].at);
    if (result) rates.push(result.rate);
    run = [];
  };
  for (const r of rows) {
    const prev = run[run.length - 1];
    if (r.kind !== 'battery' || r.level == null) {
      finish();
      continue;
    }
    if (prev && (r.level > prev.level! || r.at - prev.at > 3600000)) finish();
    run.push(r);
  }
  const sorted = rates.slice(-10).sort((a, b) => a - b);
  if (sorted.length < 3) return;
  const rate = sorted[Math.floor(sorted.length / 2)];
  // Compare disjoint windows. Exclude the active discharge and ignore short samples.
  const median = (values: number[]) => values.slice().sort((a, b) => a - b)[1];
  const change =
    rates.length >= 6
      ? Math.round(100 * (median(rates.slice(0, 3)) / median(rates.slice(-3)) - 1))
      : null;
  return { rate, fullMinutes: Math.round(6000 / rate), sessions: sorted.length, change };
}
