import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { DEFAULT_OPTIONS, SlugFactory, resolveSeparator } from "./slugify.ts";

export type ParsedArgs = {
  command: string;
  titles: string[];
  maxLength: number;
  separator: string;
  fallback: string;
  json: boolean;
};

export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

const KNOWN_COMMANDS: ReadonlySet<string> = new Set(["slugify", "batch", "help", "version"]);

const USAGE = [
  "Usage: slugify <title...> [--max N] [--sep CHAR] [--fallback TEXT] [--json]",
  "       batch [--max N] [--sep CHAR] [--fallback TEXT] [--json]",
  "",
  "Commands: slugify (default), batch, help, version",
  "Flags:",
  "  -m, --max N        maximum slug length, 4..120 (default 60)",
  "  -s, --sep CHAR     separator: -, _, ., ~ or dash/underscore/dot/tilde",
  "      --fallback T   slug for titles without usable characters (default item)",
  "      --json         print a JSON array instead of one slug per line",
].join("\n");

function readMax(raw: string | undefined): number {
  if (raw === undefined) {
    throw new UsageError("--max requires a value");
  }
  const value = Number.parseInt(raw, 10);
  if (!Number.isInteger(value) || value < 4 || value > 120) {
    throw new UsageError(`--max must be between 4 and 120, received ${raw}`);
  }
  return value;
}

export function parseArgs(argv: readonly string[]): ParsedArgs {
  const parsed: ParsedArgs = {
    command: "slugify",
    titles: [],
    maxLength: DEFAULT_OPTIONS.maxLength,
    separator: DEFAULT_OPTIONS.separator,
    fallback: DEFAULT_OPTIONS.fallback,
    json: false,
  };
  const queue = [...argv];
  const first = queue[0];
  if (first !== undefined && KNOWN_COMMANDS.has(first)) {
    parsed.command = queue.shift() ?? "slugify";
  }
  while (queue.length > 0) {
    const token = queue.shift() ?? "";
    if (token === "-m" || token === "--max") {
      parsed.maxLength = readMax(queue.shift());
    } else if (token === "-s" || token === "--sep") {
      const raw = queue.shift();
      if (raw === undefined) {
        throw new UsageError("--sep requires a value");
      }
      parsed.separator = resolveSeparator(raw);
    } else if (token === "--fallback") {
      const raw = queue.shift();
      if (raw === undefined) {
        throw new UsageError("--fallback requires a value");
      }
      parsed.fallback = raw;
    } else if (token === "--json") {
      parsed.json = true;
    } else if (token === "-h" || token === "--help") {
      parsed.command = "help";
    } else if (token.startsWith("-")) {
      throw new UsageError(`unknown flag: ${token}`);
    } else {
      parsed.titles.push(token);
    }
  }
  return parsed;
}

export function formatSlugs(slugs: readonly string[], json: boolean): string {
  return json ? JSON.stringify(slugs, null, 2) : slugs.join("\n");
}

export function run(argv: readonly string[], stdin: string): number {
  let parsed: ParsedArgs;
  try {
    parsed = parseArgs(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`error: ${message}`);
    return 1;
  }
  if (parsed.command === "help") {
    console.log(USAGE);
    return 0;
  }
  if (parsed.command === "version") {
    console.log("0.1.0");
    return 0;
  }
  const factory = new SlugFactory({
    maxLength: parsed.maxLength,
    separator: parsed.separator,
    fallback: parsed.fallback,
  });
  if (parsed.command === "batch") {
    const titles = stdin
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    if (titles.length === 0) {
      console.error("error: no titles on stdin");
      return 2;
    }
    console.log(formatSlugs(titles.map((title) => factory.next(title)), parsed.json));
    return 0;
  }
  if (parsed.command !== "slugify") {
    console.error(`error: unknown command: ${parsed.command}`);
    return 1;
  }
  if (parsed.titles.length === 0) {
    console.error("error: no titles supplied");
    return 2;
  }
  console.log(formatSlugs(parsed.titles.map((title) => factory.next(title)), parsed.json));
  return 0;
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  const argv = process.argv.slice(2);
  const stdin = argv.includes("batch") ? readFileSync(0, "utf8") : "";
  process.exitCode = run(argv, stdin);
}
