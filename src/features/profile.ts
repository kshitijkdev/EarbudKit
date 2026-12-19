import { decode } from './presets';
import type { Rule } from './rules';
export type Profile = {
  version: 1;
  nickname: string;
  icon: 'headphones' | 'earbuds';
  threshold: number;
  alerts: boolean;
  theme: 'system' | 'light' | 'dark';
  accent: 'crimson' | 'blue' | 'amber' | 'emerald';
  bands: number[];
  rules: Rule[];
};
export function readProfile(text: string, device: string): Profile {
  if (text.length > 80000) throw Error('Large profile');
  const p = JSON.parse(text);
  if (
    p.version !== 1 ||
    typeof p.nickname !== 'string' ||
    p.nickname.length > 80 ||
    !['headphones', 'earbuds'].includes(p.icon) ||
    ![10, 20, 30].includes(p.threshold) ||
    typeof p.alerts !== 'boolean' ||
    !['system', 'light', 'dark'].includes(p.theme) ||
    !['crimson', 'blue', 'amber', 'emerald'].includes(p.accent) ||
    !Array.isArray(p.rules) ||
    p.rules.length > 100
  )
    throw Error('Invalid profile');
  const [eq] = decode(
    JSON.stringify({ version: 1, presets: [{ name: 'Profile', bands: p.bands }] }),
  );
  const rules = p.rules.map(({ start, end, weekend, volume, minutes, eq }: Rule, i: number) => {
    if (
      ![start, end].every((v) => Number.isInteger(v) && v >= 0 && v <= 23) ||
      typeof weekend !== 'boolean' ||
      !Number.isInteger(volume) ||
      volume < 0 ||
      volume > 100 ||
      ![0, 15, 30, 45, 60].includes(minutes) ||
      !['Flat', 'Bass Boost', 'Vocal', 'Treble'].includes(eq)
    )
      throw Error('Invalid action');
    return {
      device,
      id: Date.now() + '-' + i,
      enabled: false,
      last: 0,
      start,
      end,
      weekend,
      volume,
      minutes,
      eq,
    };
  });
  return { ...p, bands: eq.bands, rules };
}
