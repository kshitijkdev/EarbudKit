import { readProfile } from '../../features/profile';
const rule = {
  start: 0,
  end: 8,
  volume: 25,
  weekend: false,
  minutes: 15,
  eq: 'Vocal',
  enabled: true,
  device: 'source',
};
const data = {
  version: 1,
  nickname: 'buds',
  icon: 'earbuds',
  threshold: 20,
  alerts: true,
  theme: 'dark',
  accent: 'blue',
  bands: [0, 0, 0, 0, 0],
  rules: [rule],
};
const [copy] = readProfile(JSON.stringify(data), 'target').rules;
if (copy.enabled || copy.device !== 'target') throw Error('unsafe restore');
rule.volume = 101;
let rejected = false;
try {
  readProfile(JSON.stringify(data), 'target');
} catch {
  rejected = true;
}
if (!rejected) throw Error('invalid volume');
