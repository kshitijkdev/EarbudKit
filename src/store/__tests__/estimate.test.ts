import { estimate, trends } from '../../features/estimate';
const rows = [90, 80, 70].map((level, i) => ({ level, at: i * 1800000, kind: 'battery' }));
if (estimate(rows, 3600000)?.minutes !== 210) throw Error('runtime');
for (const row of [
  { kind: 'battery', level: 85 },
  { kind: 'offline', level: null },
]) {
  if (estimate([...rows, { ...row, at: 4000000 }], 4000000)) throw Error('reset');
}
if (estimate(rows, 6000000) || estimate(rows.slice(1), 3600000)) throw Error('stale or sparse');

const archive = [0, 1, 2, 3].flatMap((i) => rows.map((r) => ({ ...r, at: r.at + i * 7200000 })));
if (trends(archive)?.fullMinutes !== 300 || trends(rows)) throw Error('historical median');
