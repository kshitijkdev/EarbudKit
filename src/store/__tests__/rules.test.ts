import { Rule, winner } from '../../features/rules';
const r: Rule = {
  id: '1',
  device: 'a',
  enabled: true,
  start: 22,
  end: 6,
  weekend: true,
  volume: 25,
  minutes: 0,
  last: 0,
  eq: 'Flat',
};
const sat = new Date(2026, 0, 3, 23);
if (
  winner([r], 'a', sat) !== r ||
  winner([r], 'b', sat) ||
  winner([r], 'a', new Date(2026, 0, 3, 6)) ||
  winner([r], 'a', new Date(2026, 0, 5, 2)) ||
  winner([{ ...r, last: +sat }, r], 'a', sat)
)
  throw Error('schedule');
