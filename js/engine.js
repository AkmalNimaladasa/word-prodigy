// Word Prodigy engine: dictionary (DAWG), board rules, scoring, move generator, AI.
// Pure logic, no DOM. Works in browser (window.WP) and Node (module.exports) for tests.
(function (G) {
'use strict';
const N = 15, CENTER = 112, ALL = (1 << 26) - 1;
const VAL = [1,3,3,2,1,4,2,4,1,8,5,1,3,1,1,3,10,1,1,1,1,4,4,8,4,10];
const DIST = [9,2,2,4,12,2,3,2,9,1,1,4,2,6,8,2,1,6,4,6,4,2,2,1,2,1]; // + 2 blanks
const PREM = new Array(225).fill('');
(function () {
  const put = (t, list) => list.forEach(([r, c]) => { PREM[r * N + c] = t; });
  const sym = pts => { const o = []; pts.forEach(([r, c]) => { [[r,c],[c,r],[14-r,c],[r,14-c],[14-r,14-c],[c,14-r],[14-c,r],[14-c,14-r]].forEach(p => o.push(p)); }); return o; };
  put('DL', sym([[0,3],[2,6],[3,7],[6,6]]));
  put('TL', sym([[1,5],[5,5]]));
  put('DW', sym([[1,1],[2,2],[3,3],[4,4]]));
  put('TW', sym([[0,0],[0,7]]));
  PREM[CENTER] = 'ST';
})();
const LM = { DL: 2, TL: 3 }, WM = { DW: 2, TW: 3, ST: 2 };

// ---------- dictionary ----------
let D = null; // Uint32Array
function loadDict(buf) { D = new Uint32Array(buf); }
const eL = e => e & 31, eF = e => (e >> 5) & 1, eLast = e => (e >> 6) & 1, eC = e => e >>> 7;
function child(node, l) { // node = index of first edge; returns edge index or -1
  if (!node) return -1;
  for (let i = node; ; i++) { const e = D[i]; if (eL(e) === l) return i; if (eLast(e)) return -1; }
}
function isWord(w) {
  let node = 1, e = -1;
  for (let i = 0; i < w.length; i++) { const l = w.charCodeAt(i) - 65; if (l < 0 || l > 25) return false; e = child(node, l); if (e < 0) return false; node = eC(D[e]); }
  return e >= 0 && eF(D[e]) === 1;
}
// all words matching letters (anagram helper, uses rack counts, '?' blanks)
function anagrams(letters, minLen) {
  const cnt = new Array(27).fill(0); for (const ch of letters.toUpperCase()) { if (ch === '?') cnt[26]++; else cnt[ch.charCodeAt(0) - 65]++; }
  const out = []; const word = [];
  (function rec(node) {
    for (let i = node; node; i++) { const e = D[i], l = eL(e); let used = -1;
      if (cnt[l]) used = l; else if (cnt[26]) used = 26;
      if (used >= 0) { cnt[used]--; word.push(String.fromCharCode(65 + l)); if (eF(e) && word.length >= (minLen || 2)) out.push(word.join('')); if (eC(e)) rec(eC(e)); word.pop(); cnt[used]++; }
      if (eLast(e)) break; }
  })(1);
  return [...new Set(out)];
}

// ---------- tiles ----------
function newBag(rand) {
  const bag = []; DIST.forEach((n, l) => { for (let i = 0; i < n; i++) bag.push(String.fromCharCode(65 + l)); }); bag.push('?', '?');
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor((rand || Math.random)() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  return bag;
}
const tileVal = ch => ch === '?' ? 0 : VAL[ch.charCodeAt(0) - 65];

// ---------- scoring a placement (used for player moves and to verify generated moves) ----------
// board: Array(225) of null | {ch:'A', b:true|false}; placed: [{i, ch, b}]
function evaluate(board, placed) {
  if (!placed.length) return { ok: false, err: 'Place some tiles first.' };
  const at = new Map(placed.map(p => [p.i, p]));
  for (const p of placed) if (board[p.i]) return { ok: false, err: 'That square is taken.' };
  const rows = new Set(placed.map(p => (p.i / N) | 0)), cols = new Set(placed.map(p => p.i % N));
  let dir; // 1 across, N down
  if (rows.size === 1 && cols.size === 1) dir = 0; else if (rows.size === 1) dir = 1; else if (cols.size === 1) dir = N; else return { ok: false, err: 'Tiles must be in one straight line.' };
  const get = i => at.get(i) || board[i];
  const empty = board.every(x => !x);
  // single tile: pick the direction that makes the longer word
  if (dir === 0) {
    const i = placed[0].i, r = (i / N) | 0, c = i % N;
    const h = (c > 0 && board[i - 1]) || (c < 14 && board[i + 1]), v = (r > 0 && board[i - N]) || (r < 14 && board[i + N]);
    dir = h ? 1 : v ? N : 1;
  }
  const sorted = placed.map(p => p.i).sort((a, b) => a - b);
  const step = dir, line = i => dir === 1 ? (i / N) | 0 : i % N;
  const prevOk = i => dir === 1 ? i % N > 0 : i >= N, nextOk = i => dir === 1 ? i % N < 14 : i < 210;
  for (let i = sorted[0]; i < sorted[sorted.length - 1]; i += step) if (!get(i)) return { ok: false, err: 'There is a gap in your word.' };
  let s = sorted[0]; while (prevOk(s) && get(s - step)) s -= step;
  let e = sorted[sorted.length - 1]; while (nextOk(e) && get(e + step)) e += step;
  const words = [];
  const wordAt = (from, to, st) => { let w = '', sum = 0, wm = 1, cells = []; for (let i = from; i <= to; i += st) { const t = get(i), v = t.b ? 0 : tileVal(t.ch); w += t.ch; cells.push(i); if (at.has(i)) { sum += v * (LM[PREM[i]] || 1); wm *= (WM[PREM[i]] || 1); } else sum += v; } return { w, score: sum * wm, cells }; };
  const main = wordAt(s, e, step);
  if (main.w.length >= 2) words.push(main);
  const perp = dir === 1 ? N : 1;
  const pPrev = i => perp === 1 ? i % N > 0 : i >= N, pNext = i => perp === 1 ? i % N < 14 : i < 210;
  let touches = false;
  for (const p of placed) {
    let a = p.i; while (pPrev(a) && get(a - perp)) a -= perp;
    let b = p.i; while (pNext(b) && get(b + perp)) b += perp;
    if (a !== b) { words.push(wordAt(a, b, perp)); touches = true; }
  }
  if (main.cells.some(i => !at.has(i))) touches = true;
  if (empty) { if (!at.has(CENTER)) return { ok: false, err: 'The first word must cover the centre star.' }; if (placed.length < 2) return { ok: false, err: 'The first word needs at least 2 letters.' }; }
  else if (!touches) return { ok: false, err: 'Your word must connect to the tiles on the board.' };
  if (!words.length) return { ok: false, err: 'Make a word of at least 2 letters.' };
  const bad = words.filter(w => !isWord(w.w));
  let score = words.reduce((a, w) => a + w.score, 0); const bingo = placed.length === 7; if (bingo) score += 50;
  return { ok: bad.length === 0, err: bad.length ? (bad.map(w => w.w).join(', ') + (bad.length > 1 ? ' are not words.' : ' is not a word.')) : '', bad: bad.map(w => w.w), words, score, bingo, main: main.w.length >= 2 ? main.w : words[0].w };
}

// ---------- move generator (Appel & Jacobson) ----------
function genMoves(board, rack) {
  const cnt = new Array(27).fill(0); for (const ch of rack) cnt[ch === '?' ? 26 : ch.charCodeAt(0) - 65]++;
  const moves = []; const seen = new Set();
  const empty = board.every(x => !x);
  for (const dir of [1, N]) {
    const perp = dir === 1 ? N : 1;
    const idx = (ln, pos) => dir === 1 ? ln * N + pos : pos * N + ln;
    const cross = new Int32Array(225).fill(ALL), hasX = new Uint8Array(225);
    for (let i = 0; i < 225; i++) {
      if (board[i]) continue;
      const r = (i / N) | 0, c = i % N;
      const pPrev = j => perp === 1 ? j % N > 0 : j >= N, pNext = j => perp === 1 ? j % N < 14 : j < 210;
      let pre = '', suf = '', j = i;
      while (pPrev(j) && board[j - perp]) { j -= perp; pre = board[j].ch + pre; }
      j = i; while (pNext(j) && board[j + perp]) { j += perp; suf += board[j].ch; }
      if (pre || suf) { hasX[i] = 1; let m = 0; for (let l = 0; l < 26; l++) if (isWord(pre + String.fromCharCode(65 + l) + suf)) m |= 1 << l; cross[i] = m; }
    }
    const filled = (ln, pos) => !!board[idx(ln, pos)];
    const isAnchor = (ln, pos) => { const i = idx(ln, pos); if (board[i]) return false; if (empty) return i === CENTER; const r = (i / N) | 0, c = i % N; return (r > 0 && board[i - N]) || (r < 14 && board[i + N]) || (c > 0 && board[i - 1]) || (c < 14 && board[i + 1]); };
    for (let ln = 0; ln < N; ln++) {
      for (let a = 0; a < N; a++) {
        if (!isAnchor(ln, a)) continue;
        const tiles = []; // {ch, b, i, placed}
        const record = (start) => {
          const placed = tiles.filter(t => t.placed);
          if (!placed.length) return;
          const key = placed.map(t => t.i + t.ch + (t.b ? '*' : '')).sort().join(',');
          if (seen.has(key)) return; seen.add(key);
          // score inline
          let sum = 0, wm = 1, xs = 0, w = '';
          for (const t of tiles) {
            const v = t.b ? 0 : VAL[t.ch.charCodeAt(0) - 65]; w += t.ch;
            if (t.placed) {
              const lm = LM[PREM[t.i]] || 1, m = WM[PREM[t.i]] || 1; sum += v * lm; wm *= m;
              if (hasX[t.i]) { let cs = 0, j = t.i; const pPrev = k => perp === 1 ? k % N > 0 : k >= N, pNext = k => perp === 1 ? k % N < 14 : k < 210; while (pPrev(j) && board[j - perp]) { j -= perp; cs += board[j].b ? 0 : tileVal(board[j].ch); } j = t.i; while (pNext(j) && board[j + perp]) { j += perp; cs += board[j].b ? 0 : tileVal(board[j].ch); } xs += (cs + v * lm) * m; }
            } else sum += v;
          }
          let score = (w.length >= 2 ? sum * wm : 0) + xs + (placed.length === 7 ? 50 : 0);
          if (w.length < 2 && !xs) return;
          moves.push({ placed: placed.map(t => ({ i: t.i, ch: t.ch, b: t.b })), word: w, score, dir, start: tiles[0].i, leave: '' });
        };
        const extendRight = (node, pos, fin) => {
          if (pos > 14 || !filled(ln, pos)) {
            if (fin && pos > a) record();
            if (pos > 14) return;
            const i = idx(ln, pos), m = cross[i];
            for (let k = node; node; k++) { const e = D[k], l = eL(e);
              if (m & (1 << l)) {
                const ch = String.fromCharCode(65 + l);
                if (cnt[l]) { cnt[l]--; tiles.push({ ch, b: false, i, placed: true }); extendRight(eC(e), pos + 1, eF(e)); tiles.pop(); cnt[l]++; }
                if (cnt[26]) { cnt[26]--; tiles.push({ ch, b: true, i, placed: true }); extendRight(eC(e), pos + 1, eF(e)); tiles.pop(); cnt[26]++; }
              }
              if (eLast(e)) break; }
          } else {
            const t = board[idx(ln, pos)], k = child(node, t.ch.charCodeAt(0) - 65);
            if (k < 0) return;
            tiles.push({ ch: t.ch, b: t.b, i: idx(ln, pos), placed: false }); extendRight(eC(D[k]), pos + 1, eF(D[k])); tiles.pop();
          }
        };
        if (a > 0 && filled(ln, a - 1)) {
          let k = a - 1; while (k > 0 && filled(ln, k - 1)) k--;
          let node = 1, ok = true;
          for (let p = k; p < a; p++) { const t = board[idx(ln, p)]; const e = child(node, t.ch.charCodeAt(0) - 65); if (e < 0) { ok = false; break; } tiles.push({ ch: t.ch, b: t.b, i: idx(ln, p), placed: false }); node = eC(D[e]); }
          if (ok) extendRight(node, a, false);
          tiles.length = 0;
        } else {
          let limit = 0; for (let p = a - 1; p >= 0 && !filled(ln, p) && !isAnchor(ln, p); p--) limit++;
          const left = []; // letters placed to the left of anchor
          const leftPart = (node, lim) => {
            // place left letters ending at a-1
            tiles.length = 0; left.forEach((t, k) => tiles.push({ ch: t.ch, b: t.b, i: idx(ln, a - left.length + k), placed: true }));
            extendRight(node, a, false);
            if (lim <= 0) return;
            for (let k = node; node; k++) { const e = D[k], l = eL(e), ch = String.fromCharCode(65 + l);
              if (cnt[l]) { cnt[l]--; left.push({ ch, b: false }); leftPart(eC(e), lim - 1); left.pop(); cnt[l]++; }
              if (cnt[26]) { cnt[26]--; left.push({ ch, b: true }); leftPart(eC(e), lim - 1); left.pop(); cnt[26]++; }
              if (eLast(e)) break; }
          };
          leftPart(1, Math.min(limit, 7));
          tiles.length = 0;
        }
      }
    }
  }
  // rack leave for each move
  for (const m of moves) { const r = rack.slice(); for (const p of m.placed) { const j = r.indexOf(p.b ? '?' : p.ch); if (j >= 0) r.splice(j, 1); } m.leave = r.join(''); }
  moves.sort((x, y) => y.score - x.score);
  return moves;
}

// ---------- leave heuristic (simple, well-known values) ----------
const LEAVE1 = { '?': 25, S: 8, Z: 5, X: 3.5, R: 1.5, E: 1.5, H: 1, A: 0.5, C: 0.5, D: 0.5, L: 0.5, M: 0.5, N: 0.5, T: 0.5, I: -1, O: -1.5, U: -4, V: -5, W: -4, Q: -7, J: -1.5, K: -0.5, G: -2, B: -2, F: -2, P: -0.5, Y: -0.5 };
function leaveValue(leave) {
  let v = 0; const c = {}; let vow = 0, con = 0;
  for (const ch of leave) { v += LEAVE1[ch] || 0; c[ch] = (c[ch] || 0) + 1; if ('AEIOU'.includes(ch)) vow++; else if (ch !== '?') con++; }
  for (const k in c) if (c[k] > 1 && k !== '?' && k !== 'S') v -= 3 * (c[k] - 1);
  if (c.Q && !c.U && !c['?']) v -= 4;
  if (leave.length) { const d = vow - con; if (d > 1) v -= 2.5 * (d - 1); if (d < -2) v -= 2 * (-d - 2); }
  return v;
}
// AI: skill 0..1 picks around a target strength; strategic bots add leave value
function aiChoose(moves, skill, rand) {
  rand = rand || Math.random;
  if (!moves.length) return null;
  if (skill >= 0.9) { let best = null, bv = -1e9; for (const m of moves.slice(0, 400)) { const v = m.score + leaveValue(m.leave) * (skill >= 0.97 ? 1 : 0.6); if (v > bv) { bv = v; best = m; } } return best; }
  const top = moves[0].score, target = top * (0.25 + skill * 0.7) * (0.85 + rand() * 0.3);
  // weaker bots favour shorter/common-length words
  let pool = moves.filter(m => skill > 0.5 || m.word.length <= 5 + Math.round(skill * 4));
  if (!pool.length) pool = moves;
  let best = pool[0], bd = 1e9;
  for (const m of pool) { const d = Math.abs(m.score - target) + (rand() * 4); if (d < bd) { bd = d; best = m; } }
  return best;
}

const API = { N, CENTER, VAL, DIST, PREM, LM, WM, loadDict, isWord, anagrams, newBag, tileVal, evaluate, genMoves, leaveValue, aiChoose, get dictReady() { return !!D; } };
if (typeof module !== 'undefined') module.exports = API; else G.WP = API;
})(typeof window !== 'undefined' ? window : globalThis);
