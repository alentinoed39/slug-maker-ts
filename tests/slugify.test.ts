import test from "node:test";
import assert from "node:assert/strict";

import { DEFAULT_OPTIONS, SlugFactory, resolveSeparator, slugify, withSuffix } from "../src/slugify.ts";
import { transliterate } from "../src/transliterate.ts";
import { formatSlugs, parseArgs, UsageError } from "../src/cli.ts";

test("joins lowercased words with the default separator", () => {
  assert.equal(slugify("Hello World"), "hello-world");
  assert.equal(slugify("  Leading   and trailing  "), "leading-and-trailing");
});

test("strips combining marks from latin titles", () => {
  assert.equal(slugify("Crème Brûlée"), "creme-brulee");
  assert.equal(slugify("Čapek Dvořák"), "capek-dvorak");
});

test("folds german and nordic sequences", () => {
  assert.equal(slugify("Straße"), "strasse");
  assert.equal(slugify("Ærø Skøbing"), "aero-skobing");
});

test("maps greek and cyrillic letters", () => {
  assert.equal(transliterate("αθηνα"), "athena");
  assert.equal(slugify("Привет мир"), "privet-mir");
});

test("falls back when nothing usable survives", () => {
  assert.equal(slugify("!!!"), DEFAULT_OPTIONS.fallback);
  assert.equal(slugify("!!!", { fallback: "untitled" }), "untitled");
});

test("truncates on word boundaries", () => {
  assert.equal(slugify("the quick brown fox jumps", { maxLength: 12 }), "the-quick");
  assert.equal(slugify("supercalifragilistic", { maxLength: 8 }), "supercal");
});

test("accepts alternate separators", () => {
  assert.equal(slugify("Hello World", { separator: "_" }), "hello_world");
  assert.equal(slugify("Hello World", { separator: "tilde" }), "hello~world");
  assert.throws(() => resolveSeparator("%"), /unsupported separator/);
});

test("collision suffixes respect the length budget", () => {
  const options = { ...DEFAULT_OPTIONS, maxLength: 12 };
  assert.equal(withSuffix("hello-world", 2, options), "hello-worl-2");
  const factory = new SlugFactory(options);
  assert.equal(factory.next("Hello World"), "hello-world");
  assert.equal(factory.next("Hello World"), "hello-worl-2");
  assert.equal(factory.next("Hello World"), "hello-worl-3");
  assert.equal(factory.size, 3);
});

test("parses commands, flags and titles", () => {
  const parsed = parseArgs(["slugify", "Hello World", "--max", "40", "--sep", "underscore", "--json"]);
  assert.equal(parsed.command, "slugify");
  assert.deepEqual(parsed.titles, ["Hello World"]);
  assert.equal(parsed.maxLength, 40);
  assert.equal(parsed.separator, "_");
  assert.equal(parsed.json, true);
  assert.equal(parseArgs(["Hello World"]).command, "slugify");
  assert.equal(parseArgs(["batch"]).command, "batch");
});

test("rejects unknown flags and out of range lengths", () => {
  assert.throws(() => parseArgs(["--bogus"]), UsageError);
  assert.throws(() => parseArgs(["--max", "3"]), UsageError);
  assert.throws(() => parseArgs(["--max", "200"]), UsageError);
});

test("formats json and line output", () => {
  assert.equal(formatSlugs(["a", "b"], false), "a\nb");
  assert.equal(formatSlugs(["a"], true), '[\n  "a"\n]');
});
