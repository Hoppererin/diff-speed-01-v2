// Fast drop-in for makefun-diff 1.0.0: WASM tokenizer (lines -> integer ids
// via an FNV-1a 64-bit hash table) + SIMD128 Myers + JS backtrack/patch.
// The WASM module (2,486 bytes) is embedded below as a base64 constant, so
// this file is self-contained and reads nothing from disk at runtime.
// Memory layout (bytes): a/b scratch at 0; texts at 1MB/9MB; hash table at
// 17MB (262144 entries x 24B); scratch arrays at ~24.1MB; Myers rows at ~26.2MB.

const KEEP = 0, DEL = 1, INS = 2;

// myers-simd.wasm (2,486 bytes) as base64. Decoded and compiled once at
// import time; the module takes no imports.
const WASM_B64 = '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';
const wasmBytes = Buffer.from(WASM_B64, 'base64');
const mod = new WebAssembly.Module(wasmBytes);
const inst = new WebAssembly.Instance(mod, {});
const { mem, ensure, myers, tokenize } = inst.exports;

const OLD_TXT = 1 << 20;
const NEW_TXT = OLD_TXT + (8 << 20);
const TABLE = NEW_TXT + (8 << 20);
const TABLE_MASK = 131071;
const SCRATCH = TABLE + 131072 * 24;
const OUT = SCRATCH;
const IDS_OLD = SCRATCH + 16;
const OFFS_OLD = IDS_OLD + (1 << 18);
const IDS_NEW = OFFS_OLD + (1 << 18);
const OFFS_NEW = IDS_NEW + (1 << 18);
const ROWS = SCRATCH + (2 << 20);

const rowBase = (d) => (d * (d + 1)) / 2;

export function run(input) {
  if (input === null || typeof input !== 'object' || typeof input.old !== 'string' || typeof input.new !== 'string') {
    throw new TypeError('makefun-diff: the input is { old, new }, two strings');
  }
  const oldBuf = Buffer.from(input.old, 'utf16le');
  const newBuf = Buffer.from(input.new, 'utf16le');
  ensure(ROWS + (1 << 20));
  let u8 = new Uint8Array(mem.buffer);
  u8.set(oldBuf, OLD_TXT);
  u8.set(newBuf, NEW_TXT);
  const n = tokenize(OLD_TXT, oldBuf.length / 2, NEW_TXT, newBuf.length / 2,
    IDS_OLD, OFFS_OLD, IDS_NEW, OFFS_NEW, TABLE, TABLE_MASK, OUT);
  let v32 = new Int32Array(mem.buffer);
  const m = v32[OUT / 4];
  const idsOld = new Int32Array(mem.buffer, IDS_OLD, n);
  const idsNew = new Int32Array(mem.buffer, IDS_NEW, m);
  const offsOld = Int32Array.from(new Int32Array(mem.buffer, OFFS_OLD, n + 1));
  const offsNew = Int32Array.from(new Int32Array(mem.buffer, OFFS_NEW, m + 1));
  const oldEndsNL = input.old.endsWith('\n');
  const newEndsNL = input.new.endsWith('\n');

  let pre = 0;
  while (pre < n && pre < m && idsOld[pre] === idsNew[pre]) pre++;
  let suf = 0;
  while (suf < n - pre && suf < m - pre && idsOld[n - 1 - suf] === idsNew[m - 1 - suf]) suf++;
  const N = n - pre - suf, M = m - pre - suf;
  const amid = new Int32Array(N + 1); amid.set(idsOld.subarray(pre, pre + N)); amid[N] = -1;
  const bmid = new Int32Array(M + 1); bmid.set(idsNew.subarray(pre, pre + M)); bmid[M] = -2;

  // --- WASM SIMD Myers forward pass (packed rows at ROWS; out at OUT) ---
  const aPtr = 0;
  const bPtr = (N + 1) * 4;
  v32 = new Int32Array(mem.buffer);
  v32.set(amid, aPtr / 4);
  v32.set(bmid, bPtr / 4);
  const D = myers(aPtr, N, bPtr, M, ROWS, OUT);
  v32 = new Int32Array(mem.buffer);
  const rows = new Int32Array(mem.buffer, ROWS);
  const kf = v32[OUT / 4 + 1];
  // --- backtrack (packed rows: V(d,k) = rows[d(d+1)/2 + (k+d)/2]) ---
  const rev = [];
  let d = D, k = kf;
  let X = rows[rowBase(D) + (kf + D) / 2];
  while (d > 0) {
    const prevBase = rowBase(d - 1);
    const x1 = k > -d ? rows[prevBase + (k + d - 2) / 2] : -1;
    const x2 = k < d ? rows[prevBase + (k + d) / 2] : -1;
    const canDel = x1 >= 0 && x1 < N;
    const canAdd = x2 >= 0 && x2 - k <= M;
    let Xpre, del;
    if (canDel && (!canAdd || x1 + 1 >= x2)) { Xpre = x1 + 1; del = true; }
    else { Xpre = x2; del = false; }
    const snake = X - Xpre;
    if (snake > 0) rev.push({ kind: KEEP, count: snake });
    rev.push({ kind: del ? DEL : INS, count: 1 });
    X = del ? x1 : x2; k = del ? k - 1 : k + 1; d--;
  }
  if (X > 0) rev.push({ kind: KEEP, count: X });
  rev.reverse();
  const mid = [];
  for (const r of rev) {
    const l = mid[mid.length - 1];
    if (l && l.kind === r.kind) l.count += r.count; else mid.push({ kind: r.kind, count: r.count });
  }
  // --- patch (identical to v1; lines sliced lazily from the original texts) ---
  const runs = [];
  if (pre > 0) runs.push({ kind: KEEP, count: pre });
  for (const r of mid) runs.push(r);
  if (suf > 0) runs.push({ kind: KEEP, count: suf });

  const oldLine = (i) => input.old.slice(offsOld[i], offsOld[i + 1]);
  const newLine = (i) => input.new.slice(offsNew[i], offsNew[i + 1]);
  const changes = [];
  let o = 0, p = 0, deleted = 0, inserted = 0;
  for (const r of runs) {
    if (r.kind === KEEP) { o += r.count; p += r.count; continue; }
    let c = changes[changes.length - 1];
    if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) { c = { o, p, dels: 0, ins: 0 }; changes.push(c); }
    if (r.kind === DEL) { c.dels += r.count; o += r.count; deleted += r.count; }
    else { c.ins += r.count; p += r.count; inserted += r.count; }
  }
  const CONTEXT = 3;
  const hunks = [];
  for (const c of changes) {
    const h = hunks[hunks.length - 1];
    const prev = h ? h[h.length - 1] : undefined;
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 2 * CONTEXT) h.push(c);
    else hunks.push([c]);
  }
  const written = (op, line, endsNL) => endsNL ? op + line : op + line + '\n%\n';
  const out = [`makefun-diff/1 old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`];
  for (const h of hunks) {
    const first = h[0], last = h[h.length - 1];
    const oldStart = Math.max(0, first.o - CONTEXT);
    const newStart = first.p - (first.o - oldStart);
    const after = Math.min(CONTEXT, n - (last.o + last.dels));
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (const c of h) {
      for (; at < c.o; at++) out.push(written('=', oldLine(at), at < n - 1 || oldEndsNL));
      for (let i = 0; i < c.dels; i++) out.push(written('-', oldLine(c.o + i), c.o + i < n - 1 || oldEndsNL));
      for (let i = 0; i < c.ins; i++) out.push(written('+', newLine(c.p + i), c.p + i < m - 1 || newEndsNL));
      at = c.o + c.dels;
    }
    for (; at < oldEnd; at++) out.push(written('=', oldLine(at), at < n - 1 || oldEndsNL));
  }
  return out.join('');
}
