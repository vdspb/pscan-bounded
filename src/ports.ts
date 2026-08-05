export interface PortRange {
  start: number;
  end: number;
}

const MIN_PORT = 1;
const MAX_PORT = 65535;

function toPort(raw: string): number {
  if (!/^\d+$/.test(raw)) {
    throw new Error(`port "${raw}" is not a number`);
  }
  const value = Number.parseInt(raw, 10);
  if (value < MIN_PORT || value > MAX_PORT) {
    throw new Error(`port ${value} is outside ${MIN_PORT}-${MAX_PORT}`);
  }
  return value;
}

export function parsePortRange(spec: string): PortRange {
  const text = spec.trim();
  if (text.length === 0) {
    throw new Error("port range is empty");
  }
  const dash = text.indexOf("-");
  if (dash === -1) {
    const single = toPort(text);
    return { start: single, end: single };
  }
  const start = toPort(text.slice(0, dash));
  const end = toPort(text.slice(dash + 1));
  if (start > end) {
    throw new Error(`port range ${text} is reversed`);
  }
  return { start, end };
}

export function expandRange(range: PortRange): number[] {
  const ports: number[] = [];
  for (let port = range.start; port <= range.end; port += 1) {
    ports.push(port);
  }
  return ports;
}
