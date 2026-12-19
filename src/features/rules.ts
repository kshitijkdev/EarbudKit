export type Rule = {
  id: string;
  device: string;
  enabled: boolean;
  start: number;
  end: number;
  weekend: boolean;
  volume: number;
  minutes: number;
  last: number;
  eq: 'Flat' | 'Vocal' | 'Bass Boost' | 'Treble';
};
export function matches(r: Rule, key: string, date: Date) {
  const hour = date.getHours();
  return (
    r.device === key &&
    r.enabled &&
    (!r.weekend || [0, 6].includes(date.getDay())) &&
    (r.start === r.end ||
      (r.start < r.end ? hour >= r.start && hour < r.end : hour >= r.start || hour < r.end))
  );
}
export function winner(rules: Rule[], key: string, date: Date) {
  const first = rules.find((r) => matches(r, key, date));
  return first && date.getTime() - first.last >= 60000 ? first : undefined;
}
