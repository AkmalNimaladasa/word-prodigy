// Engine tests: dictionary, scoring examples, and generator moves cross-checked by evaluate() over self-play games.
const fs = require('fs'), path = require('path');
const WP = require('../js/engine.js');
const buf = fs.readFileSync(path.join(__dirname, '../data/dict.bin'));
WP.loadDict(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
['QI', 'ZA', 'OK', 'EW', 'XU', 'JO', 'QAT', 'QINTAR', 'SATIRE', 'RETAINS', 'ZYZZYVA', 'CAT'].forEach(w => ok(WP.isWord(w), 'word ' + w));
['QX', 'ZZ', 'CATX', 'ABCDE', 'Q', ''].forEach(w => ok(!WP.isWord(w), 'nonword ' + w));
// enable list sanity: every word in enable1 (sample) is in DAWG
const words = fs.readFileSync(path.join(__dirname, 'enable1.txt'), 'utf8').split(/\s+/).filter(w => w.length > 2 && w.length <= 15);
for (let i = 0; i < words.length; i += 97) ok(WP.isWord(words[i].toUpperCase()), 'enable ' + words[i]);
// scoring: first move CAT through centre horizontally at row 7 cols 6..8 -> C3 A1 T1 =5 *2 (star) = 10
const B = () => new Array(225).fill(null);
let r = WP.evaluate(B(), [{ i: 7 * 15 + 6, ch: 'C' }, { i: 7 * 15 + 7, ch: 'A' }, { i: 7 * 15 + 8, ch: 'T' }]);
ok(r.ok && r.score === 10, 'CAT=10 got ' + JSON.stringify(r.score));
r = WP.evaluate(B(), [{ i: 7 * 15 + 6, ch: 'C' }, { i: 7 * 15 + 8, ch: 'T' }]); ok(!r.ok, 'gap');
r = WP.evaluate(B(), [{ i: 0, ch: 'A' }, { i: 1, ch: 'T' }]); ok(!r.ok, 'centre');
ok(WP.anagrams('RETAINS').includes('NASTIER'), 'anagram');
// self-play: every generated move must validate with the same score
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
let checked = 0, t0 = Date.now(), maxGen = 0;
for (let g = 0; g < 6; g++) {
  const board = B(), bag = WP.newBag(rnd), racks = [bag.splice(0, 7), bag.splice(0, 7)]; let turn = 0, passes = 0;
  while (passes < 2) {
    const rack = racks[turn]; const t = Date.now(); const moves = WP.genMoves(board, rack); maxGen = Math.max(maxGen, Date.now() - t);
    for (const m of moves.slice(0, 60).concat(moves.filter((_, k) => k % 37 === 0))) { const e = WP.evaluate(board, m.placed); checked++; if (!e.ok || e.score !== m.score) { ok(false, 'gen mismatch ' + m.word + ' ' + m.score + ' vs ' + JSON.stringify({ ok: e.ok, s: e.score, err: e.err })); break; } }
    const m = WP.aiChoose(moves, g % 2 ? 1 : 0.4, rnd);
    if (!m) { passes++; turn ^= 1; continue; } passes = 0;
    m.placed.forEach(p => { board[p.i] = { ch: p.ch, b: p.b }; const j = rack.indexOf(p.b ? '?' : p.ch); rack.splice(j, 1); });
    while (rack.length < 7 && bag.length) rack.push(bag.pop());
    if (!rack.length) break; turn ^= 1;
  }
}
console.log('checked moves', checked, 'max genMoves ms', maxGen, 'total ms', Date.now() - t0);
console.log(fail ? 'FAILURES ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0);
