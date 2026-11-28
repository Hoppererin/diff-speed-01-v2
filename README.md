# Diff two texts faster (WASM)

[![make.fun · diff-speed-01-run-20261126](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/Hoppererin/diff-speed-01-v2/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/Hoppererin/diff-speed-01-v2/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)

A faster drop-in for makefun-diff 1.0.0: `solve.js` returns, for every
`{ old, new }` input, exactly the patch makefun-diff 1.0.0 returns — same
Myers greedy edit script (common prefix, then common suffix, deletion
preferred when deletion and insertion reach the same point, no edge
pruning), same hunk format. It is faster because the tokenizer and the
Myers forward pass run in WebAssembly (SIMD128): lines are hashed to
integer ids by an FNV-1a 64-bit hash table inside the module, the V rows
are computed with 128-bit lanes, and the backtrack and patch builder run
in JavaScript on the same rows. The WASM module (2,486 bytes) is embedded
in `solve.js` as base64, so the entry is a single self-contained file
that reads nothing from disk at runtime.

Entered on [make.fun](https://make.fun/bounty/diff-speed-01-run-20261126)
for the $100 "Diff two texts faster, 27 November 2026" bounty.

## Run it

`main.ts` (the house driver, kept as shipped) reads every case from
`/input/cases.json`, answers each with `run()` from `solve.js`, and writes
`/output/answers.json`:

```sh
node main.ts
```

On the practice set it matches makefun-diff 1.0.0 on all 4 cases, at
about 36 ms per case warmed — roughly 1.9x faster than the pure-JS
version, which itself ran at about a quarter of the reference's CPU time.
