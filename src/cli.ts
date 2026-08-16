import { pathToFileURL } from "node:url";
import { expandRange, parsePortRange } from "./ports.ts";
import { scanPorts } from "./scan.ts";
import type { PortResult } from "./scan.ts";

export interface CliOptions {
  host: string;
  ports: string;
  concurrency: number;
  timeoutMs: number;
  showAll: boolean;
}

export const DEFAULT_CONCURRENCY = 32;
export const DEFAULT_TIMEOUT_MS = 250;

const USAGE = [
  "usage: pscan <host> --ports <start-end> [options]",
  "",
  "  --ports <spec>      single port or range, e.g. 8000-8100",
  "  --concurrency <n>   max sockets open at once (default 32)",
  "  --timeout <ms>      per-port timeout (default 250)",
  "  --all               print closed and timed-out ports too",
].join("\n");

function readNumber(flag: string, raw: string | undefined): number {
  if (raw === undefined) {
    throw new Error(`${flag} needs a value`);
  }
  const value = Number.parseInt(raw, 10);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${flag} must be a positive integer, got "${raw}"`);
  }
  return value;
}

export function parseArgs(argv: string[]): CliOptions {
  const positional: string[] = [];
  let ports = "";
  let concurrency = DEFAULT_CONCURRENCY;
  let timeoutMs = DEFAULT_TIMEOUT_MS;
  let showAll = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--ports") {
      ports = argv[i + 1] ?? "";
      i += 1;
    } else if (arg === "--concurrency") {
      concurrency = readNumber("--concurrency", argv[i + 1]);
      i += 1;
    } else if (arg === "--timeout") {
      timeoutMs = readNumber("--timeout", argv[i + 1]);
      i += 1;
    } else if (arg === "--all") {
      showAll = true;
    } else if (arg.startsWith("--")) {
      throw new Error(`unknown flag ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (positional.length !== 1) {
    throw new Error("exactly one host is required");
  }
  if (ports.length === 0) {
    throw new Error("--ports is required");
  }
  return { host: positional[0], ports, concurrency, timeoutMs, showAll };
}

function formatLine(result: PortResult): string {
  return `${result.state.padEnd(7)} ${result.port}`;
}

export async function main(argv: string[]): Promise<number> {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${(error as Error).message}\n\n${USAGE}\n`);
    return 2;
  }

  const ports = expandRange(parsePortRange(options.ports));
  const started = Date.now();
  const results = await scanPorts({
    host: options.host,
    ports,
    concurrency: options.concurrency,
    timeoutMs: options.timeoutMs,
  });

  const counts = { open: 0, closed: 0, timeout: 0 };
  for (const result of results) {
    counts[result.state] += 1;
    if (result.state === "open" || options.showAll) {
      process.stdout.write(`${formatLine(result)}\n`);
    }
  }

  const elapsed = Date.now() - started;
  process.stdout.write(
    `scanned ${results.length} ports in ${elapsed} ms ` +
      `(${counts.open} open, ${counts.closed} closed, ${counts.timeout} timeouts)\n`,
  );
  return 0;
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
