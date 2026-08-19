import { transliterate } from "./transliterate.ts";

export type SlugOptions = {
  maxLength: number;
  separator: string;
  fallback: string;
};

export const DEFAULT_OPTIONS: SlugOptions = {
  maxLength: 60,
  separator: "-",
  fallback: "item",
};

const SEPARATOR_ALIASES: Readonly<Record<string, string>> = {
  dash: "-",
  hyphen: "-",
  underscore: "_",
  dot: ".",
  tilde: "~",
};

export function resolveSeparator(raw: string): string {
  const mapped = SEPARATOR_ALIASES[raw] ?? raw;
  if (!/^[-_.~]$/.test(mapped)) {
    throw new Error(`unsupported separator: ${raw}`);
  }
  return mapped;
}

function trimSeparators(value: string, separator: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value.startsWith(separator, start)) {
    start += separator.length;
  }
  while (end > start && value.slice(start, end).endsWith(separator)) {
    end -= separator.length;
  }
  return value.slice(start, end);
}

function assemble(words: readonly string[], options: SlugOptions, separator: string): string {
  const kept: string[] = [];
  let length = 0;
  for (const word of words) {
    const addition = kept.length === 0 ? word.length : word.length + separator.length;
    if (length + addition > options.maxLength) {
      break;
    }
    kept.push(word);
    length += addition;
  }
  if (kept.length === 0) {
    const clipped = words[0]?.slice(0, options.maxLength) ?? "";
    return clipped.length > 0 ? clipped : options.fallback;
  }
  return kept.join(separator);
}

export function slugify(input: string, overrides: Partial<SlugOptions> = {}): string {
  const options: SlugOptions = { ...DEFAULT_OPTIONS, ...overrides };
  const separator = resolveSeparator(options.separator);
  const folded = transliterate(input.toLowerCase());
  const words = folded.split(/[^a-z0-9]+/).filter((word) => word.length > 0);
  if (words.length === 0) {
    return options.fallback;
  }
  return trimSeparators(assemble(words, options, separator), separator);
}

export function withSuffix(base: string, index: number, options: SlugOptions): string {
  const separator = resolveSeparator(options.separator);
  const suffix = `${separator}${index}`;
  const room = Math.max(1, options.maxLength - suffix.length);
  const head = trimSeparators(base.slice(0, room), separator);
  return `${head.length > 0 ? head : base.slice(0, room)}${suffix}`;
}

export class SlugFactory {
  #taken: Set<string> = new Set();
  #options: SlugOptions;

  constructor(overrides: Partial<SlugOptions> = {}) {
    this.#options = { ...DEFAULT_OPTIONS, ...overrides };
    resolveSeparator(this.#options.separator);
  }

  next(title: string): string {
    const base = slugify(title, this.#options);
    let candidate = base;
    let index = 2;
    while (this.#taken.has(candidate)) {
      candidate = withSuffix(base, index, this.#options);
      index += 1;
    }
    this.#taken.add(candidate);
    return candidate;
  }

  get size(): number {
    return this.#taken.size;
  }

  has(slug: string): boolean {
    return this.#taken.has(slug);
  }
}
