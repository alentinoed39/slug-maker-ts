# slug-maker-ts

A command line utility that turns titles into URL slugs. Input text is folded
to ASCII using Latin, Greek and Cyrillic tables, lowercased, split on
non-alphanumeric runs and rejoined with a configurable separator. Duplicate
titles receive a numeric suffix so a batch never emits the same slug twice.

The tool runs directly from TypeScript source on Node 22 with
`--experimental-strip-types`; there is no build step and no runtime
dependency.

## Quick start

```sh
node --experimental-strip-types src/cli.ts slugify "Hello World"
# hello-world

node --experimental-strip-types src/cli.ts slugify "Crème Brûlée" "Straße" --max 20
# creme-brulee
# strasse
```

## Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `-m`, `--max N` | `60` | Maximum slug length, accepted range 4..120 |
| `-s`, `--sep CHAR` | `-` | Separator: `-`, `_`, `.`, `~` or an alias (`dash`, `underscore`, `dot`, `tilde`) |
| `--fallback TEXT` | `item` | Slug used when a title has no usable characters |
| `--json` | off | Print a JSON array instead of one slug per line |

## Commands

| Command | Behaviour |
| --- | --- |
| `slugify <title...>` | Default command, prints one slug per title |
| `batch` | Reads newline separated titles from stdin |
| `help` | Prints usage |
| `version` | Prints the package version |

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | At least one slug was produced |
| `1` | Unknown flag, unknown command or a malformed option value |
| `2` | No titles supplied, either as arguments or on stdin |

## Sample session

```sh
$ printf 'Hello World\nHello World\nПривет мир\n' | node --experimental-strip-types src/cli.ts batch
hello-world
hello-world-2
privet-mir
```

The collision counter is per process, so two separate invocations start from
`-2` again.

## Tests

```sh
node --experimental-strip-types --test tests/*.test.ts
```

The suite covers folding tables, truncation boundaries, separator handling and
the collision counter.

Source: https://github.com/alentinoed39/slug-maker-ts
