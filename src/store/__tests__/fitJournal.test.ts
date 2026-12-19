import { summarizeFit } from '../../features/fitSummary';
const now = new Date(2026, 0, 2, 9);
const item = { at: +now, minutes: 25, note: '', left: 'S', right: 'M', comfort: 4, seal: 3 };
const { today, pairs } = summarizeFit(
  [
    item,
    { ...item, at: +new Date(2026, 0, 1, 23), comfort: 2, seal: 5 },
    { ...item, left: 'M', right: 'S', comfort: 5 },
  ],
  now,
);
if (
  today !== 50 ||
  pairs.length !== 2 ||
  pairs[0].label !== 'M / S' ||
  pairs[1].comfort !== 3 ||
  pairs[1].seal !== 4 ||
  pairs[1].count !== 2
)
  throw Error('session summary');
if (summarizeFit([], now).pairs.length) throw Error('empty history');
