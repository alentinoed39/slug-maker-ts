import test from "node:test";
import assert from "node:assert/strict";

import { run } from "../src/cli.ts";

function capture(fn: () => number): { code: number; out: string } {
  const original = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => {
    lines.push(args.map((value) => String(value)).join(" "));
  };
  try {
    return { code: fn(), out: lines.join("\n") };
  } finally {
    console.log = original;
  }
}

test("slugify command prints one slug per title", () => {
  const result = capture(() => run(["slugify", "Hello World", "Hello World"], ""));
  assert.equal(result.code, 0);
  assert.equal(result.out, "hello-world\nhello-world-2");
});

test("batch command reads titles from stdin", () => {
  const result = capture(() => run(["batch", "--json"], "One Two\n\nThree\n"));
  assert.equal(result.code, 0);
  assert.deepEqual(JSON.parse(result.out), ["one-two", "three"]);
});

test("missing titles exit with code 2", () => {
  const result = capture(() => run(["slugify"], ""));
  assert.equal(result.code, 2);
  assert.equal(result.out, "");
});

test("unknown flags exit with code 1", () => {
  const result = capture(() => run(["--bogus"], ""));
  assert.equal(result.code, 1);
});
