import test from "node:test";
import assert from "node:assert/strict";
import {
  modes,
  round,
  defaults as c,
  score,
  evaluate,
  finished,
  streak,
} from "./game.ts";
const date = "2026-12-18";
for (const m of modes)
  test(m, () => {
    const rows = [];
    for (let i = 0; i < 10; i++) {
      const r = round(m, c, rows, date);
      if (m === "daily") assert.deepEqual(r, round(m, c, rows, date));
      if (m === "speed") assert.equal(r.time, 15 - i);
      if (m === "adaptive") assert.equal(r.line.length, Math.min(8, 5 + i));
      if (m === "visual") assert.equal(new Set(r.line).size, 5);
      else if (m === "reverse")
        assert.deepEqual(r.expected, r.line.toReversed());
      else
        assert.deepEqual(
          r.expected,
          r.line
            .slice(1)
            .map((b, j) =>
              m === "math" && i % 3 === 1
                ? r.line[j] - b
                : m === "math" && i % 3 === 2
                  ? r.line[j] * b
                  : r.line[j] + b,
            ),
        );
      rows.push(
        evaluate(r, m === "visual" ? r.line : r.expected, 2, m === "visual"),
      );
    }
    assert.equal(score(rows).percent, 100);
    assert.equal(finished(m, c, rows), m !== "endless");
    assert.equal(finished("endless", c, [evaluate(rows[0], [], 3)]), true);
  });
test("streak across year", () =>
  assert.equal(
    streak(new Set(["2025-12-31", "2026-01-01"]), new Date(2026, 0, 2)),
    2,
  ));
