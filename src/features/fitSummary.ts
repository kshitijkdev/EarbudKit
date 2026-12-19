export type Trial = {
  at: number;
  minutes: number;
  note: string;
  left: string;
  right: string;
  comfort: number;
  seal: number;
};

export function summarizeFit(entries: Trial[], now: Date) {
  const groups = new Map<string, { comfort: number; seal: number; count: number }>();
  let today = 0;
  for (const item of entries) {
    if (new Date(item.at).toDateString() === now.toDateString()) today += item.minutes;
    const key = item.left + ' / ' + item.right;
    const group = groups.get(key) ?? { comfort: 0, seal: 0, count: 0 };
    group.comfort += item.comfort;
    group.seal += item.seal;
    group.count++;
    groups.set(key, group);
  }
  const pairs = Array.from(groups, ([label, g]) => ({
    label,
    count: g.count,
    comfort: g.comfort / g.count,
    seal: g.seal / g.count,
  })).sort((a, b) => b.comfort - a.comfort || b.seal - a.seal || b.count - a.count);
  return { today, pairs };
}
