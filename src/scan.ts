import net from "node:net";

export type PortState = "open" | "closed" | "timeout";

export interface ScanOptions {
  host: string;
  ports: number[];
  concurrency: number;
  timeoutMs: number;
}

export interface PortResult {
  port: number;
  state: PortState;
}

export function probePort(
  host: string,
  port: number,
  timeoutMs: number,
): Promise<PortResult> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;

    const finish = (state: PortState): void => {
      if (settled) {
        return;
      }
      settled = true;
      socket.destroy();
      resolve({ port, state });
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish("open"));
    socket.once("timeout", () => finish("timeout"));
    socket.once("error", () => finish("closed"));
    socket.connect(port, host);
  });
}

export async function scanPorts(options: ScanOptions): Promise<PortResult[]> {
  const { host, ports, concurrency, timeoutMs } = options;
  if (concurrency < 1) {
    throw new Error("concurrency must be at least 1");
  }
  if (ports.length === 0) {
    return [];
  }

  const results: PortResult[] = new Array(ports.length);
  let next = 0;

  const worker = async (): Promise<void> => {
    while (next < ports.length) {
      const index = next;
      next += 1;
      results[index] = await probePort(host, ports[index], timeoutMs);
    }
  };

  const size = Math.min(concurrency, ports.length);
  const workers: Promise<void>[] = [];
  for (let i = 0; i < size; i += 1) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}
