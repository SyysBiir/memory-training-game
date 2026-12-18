export const modes = [
  "classic",
  "speed",
  "endless",
  "reverse",
  "math",
  "visual",
  "daily",
  "adaptive",
] as const;
export type Mode = (typeof modes)[number];
export const defaults = { size: 5, show: 2, time: 15, count: 10 };
export type Config = typeof defaults;
export type Round = {
  line: number[];
  expected: number[];
  op: string;
  time: number;
};
export type Entry = Round & { answers: (number | null)[]; elapsed: number };
export type Session = {
  mode: Mode;
  date: string;
  rows: Entry[];
  config: Config;
};

export function day(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function streak(dates: Set<string>, now = new Date()) {
  const d = new Date(now);
  if (!dates.has(day(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (dates.has(day(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
export function score(rows: Entry[]) {
  let hits = 0,
    total = 0;
  for (const r of rows)
    r.expected.forEach((v, i) => {
      total++;
      if (v === r.answers[i]) hits++;
    });
  return {
    hits,
    total,
    errors: total - hits,
    percent: total ? Math.round((100 * hits) / total) : 0,
  };
}
export function finished(mode: Mode, config: Config, rows: Entry[]) {
  return mode === "endless"
    ? score(rows).errors >= 3
    : rows.length >= config.count;
}
export function round(
  mode: Mode,
  c: Config,
  rows: Entry[],
  date: string,
): Round {
  let size = c.size;
  if (mode === "adaptive")
    for (const r of rows) {
      const p = score([r]).percent;
      size = Math.min(8, Math.max(3, size + (p === 100 ? 1 : p < 60 ? -1 : 0)));
    }
  let seed = Number(date.replaceAll("-", "")) + rows.length * 7919;
  function pick(n: number) {
    if (mode !== "daily") return Math.floor(Math.random() * n);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const cells = Array.from({ length: 16 }, (_, i) => i);
  const line = Array.from({ length: size }, () =>
    mode === "visual" ? cells.splice(pick(cells.length), 1)[0] : 1 + pick(7),
  );
  const op = mode === "math" ? ["+", "−", "×"][rows.length % 3] : "+";
  const expected =
    mode === "visual"
      ? [...line].sort((a, b) => a - b)
      : mode === "reverse"
        ? [...line].reverse()
        : line
            .slice(1)
            .map((b, i) =>
              op === "×" ? line[i] * b : op === "−" ? line[i] - b : line[i] + b,
            );
  return {
    line,
    expected,
    op,
    time: mode === "speed" ? Math.max(3, c.time - rows.length) : c.time,
  };
}
export function evaluate(
  r: Round,
  values: (number | null)[],
  elapsed: number,
  visual = false,
): Entry {
  const answers = visual
    ? r.expected.map((v) => (values.includes(v) ? v : null))
    : [...values];
  return { ...r, answers, elapsed };
}
