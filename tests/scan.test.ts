import test from "node:test";
import assert from "node:assert/strict";
import { expandRange, parsePortRange } from "../src/ports.ts";
import { scanPorts } from "../src/scan.ts";
import { parseArgs } from "../src/cli.ts";

test("parses a single port", () => {
  assert.deepEqual(parsePortRange("8080"), { start: 8080, end: 8080 });
});

test("parses an inclusive range", () => {
  assert.deepEqual(parsePortRange("8000-8003"), { start: 8000, end: 8003 });
  assert.deepEqual(expandRange({ start: 8000, end: 8003 }), [
    8000,
    8001,
    8002,
    8003,
  ]);
});

test("rejects reversed ranges", () => {
  assert.throws(() => parsePortRange("9000-8000"), /reversed/);
});

test("rejects ports outside the valid span", () => {
  assert.throws(() => parsePortRange("0-10"), /outside/);
  assert.throws(() => parsePortRange("65535-70000"), /outside/);
});

test("rejects non numeric ports", () => {
  assert.throws(() => parsePortRange("http"), /not a number/);
});

test("cli falls back to a bounded concurrency", () => {
  const options = parseArgs(["127.0.0.1", "--ports", "8000-8100"]);
  assert.equal(options.concurrency, 32);
  assert.equal(options.timeoutMs, 250);
  assert.equal(options.showAll, false);
});

test("cli needs a host and a port spec", () => {
  assert.throws(() => parseArgs(["--ports", "80"]), /one host/);
  assert.throws(() => parseArgs(["127.0.0.1"]), /--ports is required/);
});

test("scan keeps results in request order", async () => {
  const results = await scanPorts({
    host: "127.0.0.1",
    ports: [1, 2, 3],
    concurrency: 2,
    timeoutMs: 150,
  });
  assert.deepEqual(
    results.map((result) => result.port),
    [1, 2, 3],
  );
  assert.equal(results.length, 3);
});
