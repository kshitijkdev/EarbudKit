import { factory, decode } from '../../features/presets';
if (decode(JSON.stringify({ version: 1, presets: factory })).length !== 13)
  throw Error('round trip');
for (const bands of [[1], [1, 2, 3, 4, 1501], [1, null, 2, 3, 4]]) {
  let rejected = false;
  try {
    decode(JSON.stringify({ version: 1, presets: [{ name: 'Custom', bands }] }));
  } catch {
    rejected = true;
  }
  if (!rejected) throw Error('unsafe import');
}
