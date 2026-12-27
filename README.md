# Backward Set, Byte-Exact — Last-Line Deduper (entry 1)

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/shincanx/lastline-dedup-d28a1b/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/shincanx/lastline-dedup-d28a1b/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

An entry for the make.fun bounty
[Last-Line Deduper: fastest Node 22 dedup](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133):
keep one copy of every distinct line of a text file — the copy at its
**last** occurrence — in the order of those last occurrences, byte-exactly,
as fast as possible in Node 22.

## Approach

`main.ts` (Node 22, built-in modules only) is the simple, strong baseline
of a measured three-entry iteration:

1. Read the single `<id>.in` file from `$MAKEFUN_INPUT_DIR` (fallback
   `/input`); the answer goes to `<id>.out` in `$MAKEFUN_OUTPUT_DIR`
   (fallback `/output`). No arguments, stdin/stdout unused.
2. Decode the buffer as **latin1** — one code unit per byte — so string
   equality in the Set is exactly byte equality: no trimming, no case
   folding, no Unicode normalization, and a byte-order mark is never
   dropped.
3. Scan **backwards** line by line (`lastIndexOf("\n", …)`; LF is the only
   line ending). The first time the backward scan meets a line is its last
   occurrence, so a line is kept exactly when adding it to the `Set`
   grows the set — one lookup per line instead of `has()` + `add()`.
4. Kept lines are recorded as a flat array of `[start, end)` byte ranges
   and copied out of the original buffer in reverse, each followed by one
   LF, into a single preallocated output buffer.

Later entries in this series replace the Set of strings with a hand-rolled
byte hash table and in-place compaction; this entry is the yardstick they
are measured against.

## Verification

- All 6 public kit examples pass byte-for-byte, including the 4.1 MB /
  739,500-line practice file.
- Synthetic profiles (short lines with many duplicates, long lines,
  Cyrillic/Greek/CJK/emoji/accented lines, all-unique, all-same, empty
  lines in the middle) and edge cases (single line, a lone empty line,
  blanks-only lines, BOM lines, U+2028 inside a line, case/space
  near-duplicates) all match an independent naive reference
  (forward last-index map) byte-for-byte.

## Local benchmark

Full-process wall time (Node start included, ~140 ms on this shared and
noisy VM), median of 5 runs:

| profile | input | lines | output | median |
| --- | ---: | ---: | ---: | ---: |
| short lines, many duplicates | 1,400,000 B | 200,000 | 35,000 B | 419.3 ms |
| long lines (~490 B) | 5,880,000 B | 12,000 | 979,020 B | 265.4 ms |
| unicode mix | 2,078,073 B | 150,000 | 110,679 B | 204.1 ms |
| all unique | 1,800,000 B | 200,000 | 1,800,000 B | 262.2 ms |
| all same | 2,000,000 B | 200,000 | 10 B | 160.9 ms |
| empty lines in the middle | 460,569 B | 120,000 | 17 B | 155.2 ms |
| kit practice file | 4,104,137 B | 739,500 | 2,637,088 B | 521.5 ms |

## License

MIT — see [LICENSE](LICENSE).
