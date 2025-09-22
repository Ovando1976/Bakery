export function buildRuns(
  tickets: { id: string; program?: string; dueAt: number }[],
  capacity = 12
) {
  const byProg = new Map<string, { id: string; dueAt: number }[]>();
  for (const t of tickets) {
    const k = t.program || "default";
    const arr = byProg.get(k) || [];
    arr.push({ id: t.id, dueAt: t.dueAt });
    byProg.set(k, arr);
  }
  const runs: string[][] = [];
  for (const [, arr] of byProg) {
    arr.sort((a, b) => a.dueAt - b.dueAt);
    while (arr.length) {
      runs.push(arr.splice(0, capacity).map((x) => x.id));
    }
  }
  return runs;
}
