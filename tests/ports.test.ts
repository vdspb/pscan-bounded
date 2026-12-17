import test from "node:test";
import assert from "node:assert/strict";
import { expandRange, parsePortRange } from "../src/ports.ts";

test("trims surrounding whitespace", () => {
  assert.deepEqual(parsePortRange("  8000-8001  "), { start: 8000, end: 8001 });
});

test("expands a single port to one entry", () => {
  assert.deepEqual(expandRange(parsePortRange("443")), [443]);
});

test("rejects an empty spec", () => {
  assert.throws(() => parsePortRange("   "), /empty/);
});

test("keeps both ends of the range", () => {
  const range = parsePortRange("7999-8002");
  assert.equal(range.start, 7999);
  assert.equal(range.end, 8002);
  assert.equal(expandRange(range).length, 4);
});
