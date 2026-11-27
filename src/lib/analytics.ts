export type Ev = { type: string; block_id: string | null; created_at: string };

export function dayKeys(days: number, now = new Date()): string[] {
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 864e5);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function summarize(events: Ev[], days: number, now = new Date()) {
  const keys = dayKeys(days, now);
  const daily = new Map(keys.map((k) => [k, { day: k, views: 0, clicks: 0 }]));
  const perBlock = new Map<string, number>();
  let views = 0,
    clicks = 0;
  for (const e of events) {
    const row = daily.get(e.created_at.slice(0, 10));
    if (e.type === "view") {
      views++;
      if (row) row.views++;
    }
    if (e.type === "click") {
      clicks++;
      if (row) row.clicks++;
      if (e.block_id) perBlock.set(e.block_id, (perBlock.get(e.block_id) ?? 0) + 1);
    }
  }
  return { views, clicks, daily: [...daily.values()], perBlock };
}
