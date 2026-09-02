# pscan-bounded

A small, bounded port scanner written in TypeScript with no dependencies. It
checks a range of ports on a single host and caps how many sockets are open at
once, so you can scan a lab box without hammering it.

## Quick start

You need Node 22 or newer, because the code runs straight from source with the
type stripping flag.

```sh
node --experimental-strip-types src/cli.ts 127.0.0.1 --ports 8000-8100 --concurrency 32
```

Sample output for a host with one listener in range:

```text
open    8000
scanned 101 ports in 412 ms (1 open, 100 closed, 0 timeouts)
```

## How it works

- `src/ports.ts` turns `8000-8100` into a validated list of port numbers.
- `src/scan.ts` opens one `net.Socket` per port with a timeout and runs a fixed
  number of workers, so the cap is never exceeded.
- `src/cli.ts` parses arguments, runs the scan, and prints one line per port.

Results keep the order of the requested range even though the probes finish out
of order, which makes diffing two scans much easier.

## Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `--ports` | required | Single port or `start-end` range |
| `--concurrency` | `32` | Maximum sockets open at once |
| `--timeout` | `250` | Per-port timeout in milliseconds |
| `--all` | off | Also print closed and timed-out ports |

## Development and tests

```sh
git clone https://github.com/vdspb/pscan-bounded
cd pscan-bounded
node --experimental-strip-types --test tests/scan.test.ts
```

The tests cover range parsing, reversed ranges, bad port numbers, the argument
defaults, and the ordering guarantee of the worker pool. They stay offline; the
socket probe itself is checked by hand against a local listener.

## Limitations

This is a reachability helper for your own machines, not a full scanner. It only
does TCP connect checks, it does not identify services, and it stops at 65535
like any sane port number. See LICENSE for terms.
