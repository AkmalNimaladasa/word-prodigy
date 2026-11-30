// Word Prodigy: Learn (lessons), Puzzles, Word finder, Me.
'use strict';
const VOW = 'AEIOU';
const wscore = w => [...w].reduce((a, c) => a + WP.tileVal(c), 0);
// make believable phonies of a real word by changing one letter (checked against the dictionary)
function phonyOf(w, n) {
  const out = new Set(); let guard = 0;
  while (out.size < n && guard++ < 400) {
    const i = Math.random() * w.length | 0, c = w[i]; const pool = VOW.includes(c) ? VOW : 'BCDFGHKLMNPRSTVWYZ';
    const r = pool[Math.random() * pool.length | 0]; const p = w.slice(0, i) + r + w.slice(i + 1);
    if (p !== w && !WP.isWord(p)) out.add(p);
  }
  return [...out];
}
// ---------- curriculum ----------
const TWO = DRILLS.twos;
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const twoGroups = [TWO.filter(w => /[JQXZK]/.test(w)), ...chunk(TWO.filter(w => !/[JQXZK]/.test(w)), 17)];
const UNITS = [
  { id: 'start', title: 'How to score big', lessons: [{ id: 'basics', title: 'The board is your friend', kind: 'tips', tips: 'basics' }, { id: 'squares', title: 'Premium squares', kind: 'tips', tips: 'squares' }] },
  { id: 'twos', title: 'Two-letter words', badge: 'twos', lessons: twoGroups.map((g, k) => ({ id: 'two' + k, title: k === 0 ? 'The power twos' : 'Twos, part ' + k, kind: 'twos', words: g })) },
  { id: 'power', title: 'Power tiles: J Q X Z', badge: 'power', lessons: ['Z', 'X', 'J', 'Q'].map(L => ({ id: 'pow' + L, title: 'Short words with ' + L, kind: 'power', L })).concat([{ id: 'qnou', title: 'Q without U', kind: 'qnou' }]) },
  { id: 'hooks', title: 'Hooks', lessons: [{ id: 'hook1', title: 'Front hooks', kind: 'hooks', side: 0 }, { id: 'hook2', title: 'Back hooks', kind: 'hooks', side: 1 }, { id: 'hook3', title: 'S hooks on threes', kind: 'shook' }] },
  { id: 'bingo', title: 'Bingos: play all 7 tiles', lessons: [{ id: 'bing0', title: 'What is a bingo?', kind: 'tips', tips: 'bingo' }].concat(DRILLS.stems.slice(0, 6).map((s, k) => ({ id: 'stem' + k, title: s.stem + ' + one letter', kind: 'stem', stem: s }))) },
  { id: 'strat', title: 'Winning strategy', lessons: [{ id: 'rack', title: 'Keep a good rack', kind: 'tips', tips: 'rack' }, { id: 'vowel', title: 'Too many vowels?', kind: 'vowel' }, { id: 'defense', title: 'Defence and the end game', kind: 'tips', tips: 'defense' }] }
];
const LESSONS = []; UNITS.forEach(u => u.lessons.forEach(l => { l.unit = u.title; l.unitId = u.id; LESSONS.push(l); }));
const lessonIdx = id => LESSONS.findIndex(l => l.id === id);
const lessonUnlocked = i => i === 0 || !!S.done[LESSONS[i - 1].id];
function nextLesson() { return LESSONS.find(l => !S.done[l.id]) || null; }
const TIPS = {
  basics: [
    ['Every letter has points', 'Common letters like E, A and S are worth 1. Rare letters are worth more: <b>Q and Z are 10</b>, J and X are 8. The small number on each tile is its value.', 'QZJX'],
    ['Short words can score big', 'A two-letter word like <b>ZA</b> (pizza) or <b>QI</b> (life force) on the right square can beat a long word. Learning short words is the fastest way to win.', 'ZA'],
    ['Play two ways at once', 'When your tiles touch other words, every new word you make scores too. Laying a word alongside another one, making several two-letter words, is how experts score 40+ with little words.', 'OX']
  ],
  squares: [
    ['Letter squares', '<b>Double letter</b> (light blue) doubles one tile. <b>Triple letter</b> (dark blue) triples it. Put your Z or X on these!', 'X'],
    ['Word squares', '<b>Double word</b> (pink) doubles the whole word. <b>Triple word</b> (red) triples it. The centre star counts as a double word for the first move.', 'TW'],
    ['Stack them', 'A high tile on a triple letter, in a word that also covers a double word, multiplies twice. Squares only count the turn you cover them.', 'JAB']
  ],
  bingo: [
    ['50 bonus points', 'Use all 7 tiles in one turn and you get a <b>50 point bonus</b>. Top players bingo almost every game.', 'BINGO'],
    ['Magic letters', 'Letters in <b>SATIRE</b> and <b>RETINA</b> combine with almost anything. If you hold six of them, look for a 7-letter word.', 'SATIRE'],
    ['Learn stems', 'A stem is 6 letters that make a word with many 7th letters. In the next lessons you will learn the most useful ones.', 'RETINA']
  ],
  rack: [
    ['Save your S and blanks', 'An S can hook onto almost any word for extra points, and a blank can be any letter. Don\'t spend them for a few points; save them for a big play.', 'S'],
    ['Balance vowels and consonants', 'Aim to keep about 3 vowels and 4 consonants. Too many of either makes it hard to form words.', 'EAT'],
    ['Swap when stuck', 'With a rack like IIUUVWQ, swapping some tiles is often better than a 6-point play. It costs a turn, but sets you up to score.', 'SWAP']
  ],
  defense: [
    ['Watch the triple words', 'Opening a lane to a red triple-word square gives your opponent a gift. If you can\'t use it yourself, avoid opening it.', 'TW'],
    ['Count the tiles', 'Near the end, use the menu\'s "Tiles left to play" to see what your opponent might have.', 'END'],
    ['Go out first', 'When the bag is empty, whoever plays all their tiles first gets the points left on the other rack, and the other player loses them.', 'OUT']
  ]
};
VIEWS.learn = function () {
  let h = topbar() + '<h1>Learn</h1><p class="mute" style="margin:4px 0 0">Short lessons. Each one teaches words that win games.</p><div class="path">';
  const cur = LESSONS.findIndex(l => !S.done[l.id]);
  UNITS.forEach(u => {
    const dn = u.lessons.filter(l => S.done[l.id]).length;
    h += '<div class="unit"><span class="ttl" style="flex:1">' + u.title + '</span><span class="mute" style="font-weight:900;font-size:14px">' + dn + '/' + u.lessons.length + '</span></div><div class="nodes">';
    u.lessons.forEach(l => {
      const i = lessonIdx(l.id), un = lessonUnlocked(i), dn2 = S.done[l.id];
      const letter = l.kind === 'twos' ? l.words[0][0] : l.kind === 'power' ? l.L : l.kind === 'qnou' ? 'Q' : l.kind === 'stem' ? l.stem.stem[0] : (l.title.match(/[A-Z]/) || ['W'])[0];
      h += '<button class="node' + (dn2 ? ' done' : '') + (un ? '' : ' lock') + (i === cur ? ' cur' : '') + '" ' + (un ? 'data-lesson="' + l.id + '"' : '') + '>' + tileH(un ? letter : '?', '', !un) + '<span class="lab"><b>' + l.title + '</b><span>' + (dn2 ? 'Done · tap to practise' : un ? (i === cur ? 'Start here' : 'Ready') : 'Locked') + '</span></span></button>';
    });
    h += '</div>';
  });
  $('#app').innerHTML = h + '</div>';
  $$('[data-lesson]').forEach(b => b.onclick = () => { snd.tap(); startLesson(b.dataset.lesson); });
  const c = $('.node.cur'); if (c) setTimeout(() => c.scrollIntoView({ block: 'center', behavior: 'smooth' }), 200);
};
// build lesson = study cards + questions
function buildLesson(l) {
  const study = [], qs = [];
  const yesno = (w, real, why, stem) => ({ t: 'yn', w, real, why, stem: !!stem });
  const mc = (q, ans, wrong, why, sub) => ({ t: 'mc', q, ans, opts: shuffle([ans, ...wrong]), why, sub });
  if (l.kind === 'tips') { TIPS[l.tips].forEach(t => study.push({ t: 'tip', h: t[0], b: t[1], w: t[2] })); const ex = { basics: [['Which tile is worth the most?', 'Z', ['E', 'S', 'R'], 'Z is worth 10 points.'], ['Which of these is a real word?', 'QI', ['QO', 'QE', 'QA'], 'QI (life force) is a real word, and it plays the Q without a U.']], squares: [['Which square triples the whole word?', 'Red', ['Light blue', 'Dark blue', 'Pink'], 'Red is triple word. Pink is double word.'], ['Where should your X go?', 'Triple letter', ['Any plain square', 'The edge', 'Far from words'], 'X is 8 points; on a triple letter it is 24.']], bingo: [['How big is the bingo bonus?', '50', ['10', '25', '100'], 'Using all 7 tiles gives a 50 point bonus.'], ['Which rack is closest to a bingo?', 'AEINRST', ['QVWXAEI', 'UUUIIOA', 'BBCCDDF'], 'AEINRST makes RETAINS, NASTIER, RETINAS, STAINER and STEARIN.']], rack: [['Which tile should you usually save?', 'S', ['V', 'Q', 'U'], 'S hooks onto most words.'], ['A good rack has about how many vowels?', '3', ['0', '6', '7'], 'About 3 vowels and 4 consonants.']], defense: [['When the bag is empty and you play out first, you get...', 'Your opponent\'s leftover points', ['Nothing', '50 points', 'An extra turn'], 'You gain their leftover tile points and they lose them.'], ['Opening a triple-word lane helps...', 'Whoever plays there next', ['Nobody', 'Only you', 'The bag'], 'Be careful opening triple-word squares.']] }[l.tips]; ex.forEach(e => qs.push(mc(e[0], e[1], e[2], e[3]))); }
  if (l.kind === 'twos') {
    l.words.forEach(w => study.push({ t: 'word', w, m: DRILLS.mean[w] }));
    const phon = shuffle(DRILLS.phony2.filter(p => l.words.some(w => w[0] === p[0] || w[1] === p[1]))).slice(0, 6);
    shuffle(l.words).slice(0, 7).forEach(w => qs.push(yesno(w, true, w + ' means "' + DRILLS.mean[w] + '".')));
    phon.forEach(p => qs.push(yesno(p, false, p + ' is not a word. Watch out for it!')));
    shuffle(l.words).slice(0, 4).forEach(w => qs.push(mc('Which word means "' + DRILLS.mean[w] + '"?', w, shuffle(TWO.filter(x => x !== w && x[0] === w[0] || x[1] === w[1]).filter(x => x !== w)).slice(0, 3), w + ' = ' + DRILLS.mean[w] + '.')));
  }
  if (l.kind === 'power') {
    const ws = shuffle(DRILLS.power3[l.L]).slice(0, 10); const ws4 = shuffle(DRILLS.power4[l.L]).slice(0, 4);
    ws.concat(ws4).forEach(w => study.push({ t: 'word', w, m: wscore(w) + ' points before bonuses' }));
    ws.slice(0, 7).forEach(w => { const ph = phonyOf(w, 3); if (ph.length === 3) qs.push(mc('Which one is a real word?', w, ph, w + ' is worth ' + wscore(w) + ' points before bonuses.')); });
    ws.slice(7).concat(ws4).forEach(w => qs.push({ t: 'build', w, why: w + ' uses the ' + l.L + ' for ' + wscore(w) + ' points.' }));
    phonyOf(ws[0], 2).forEach(p => qs.push(yesno(p, false, p + ' is not a word.')));
  }
  if (l.kind === 'qnou') {
    const ws = DRILLS.qnou.filter(w => w.length <= 6).slice(0, 14); ws.forEach(w => study.push({ t: 'word', w, m: 'Q with no U' }));
    shuffle(ws).slice(0, 6).forEach(w => { const ph = phonyOf(w, 3); if (ph.length === 3) qs.push(mc('Which one is a real word?', w, ph, w + ' plays the Q without a U.')); });
    shuffle(ws.filter(w => w.length <= 5)).slice(0, 4).forEach(w => qs.push({ t: 'build', w, why: w + ' is a Q-without-U word.' }));
  }
  if (l.kind === 'hooks') {
    const list = shuffle(TWO.filter(w => DRILLS.hook2[w][l.side].length >= 2)).slice(0, 10);
    list.forEach(w => { const hk = DRILLS.hook2[w][l.side]; study.push({ t: 'hook', w, hk, side: l.side }); });
    list.slice(0, 8).forEach(w => { const hk = DRILLS.hook2[w][l.side]; const a = pick(hk); const wrong = shuffle('ABCDEFGHIJKLMNOPRSTUVWY'.split('').filter(c => !hk.includes(c))).slice(0, 3); qs.push(mc('Which letter can go ' + (l.side ? 'after' : 'in front of') + ' ' + w + '?', a, wrong, (l.side ? w + a : a + w) + ' is a word. ' + w + ' takes: ' + hk.join(' '), w)); });
  }
  if (l.kind === 'shook') {
    const list = shuffle(DRILLS.threes.filter(w => /[JQXZKVW]/.test(w))).slice(0, 12);
    list.forEach(w => study.push({ t: 'word', w, m: DRILLS.hook3[w][1].includes('S') ? 'takes an S: ' + w + 'S' : 'no S hook!' }));
    list.forEach(w => qs.push(yesno(w + 'S', DRILLS.hook3[w][1].includes('S'), DRILLS.hook3[w][1].includes('S') ? w + 'S is good.' : w + 'S is not a word.')));
  }
  if (l.kind === 'stem') {
    const s = l.stem; study.push({ t: 'tip', h: 'Stem: ' + s.stem, b: 'Add one of these letters to <b>' + s.stem + '</b> and you have a 7-letter bingo: <b>' + s.hits.map(h => h[0]).join(' ') + '</b>', w: s.stem });
    shuffle(s.hits).slice(0, 8).forEach(h => study.push({ t: 'word', w: h[1][0], m: s.stem + ' + ' + h[0] }));
    shuffle(s.hits).slice(0, 6).forEach(h => qs.push({ t: 'build', w: h[1][0], alt: h[1], why: s.stem + ' + ' + h[0] + ' = ' + h[1].join(', ') }));
    const no = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter(c => !s.hits.some(h => h[0] === c));
    shuffle(no).slice(0, 2).forEach(c => qs.push(yesno(s.stem + ' + ' + c, false, 'No 7-letter word: ' + s.stem + ' does not take ' + c + '.', true)));
  }
  if (l.kind === 'vowel') {
    const ws = shuffle(DRILLS.vowel).slice(0, 12); ws.forEach(w => study.push({ t: 'word', w, m: 'uses ' + [...w].filter(c => VOW.includes(c)).length + ' vowels' }));
    ws.slice(0, 6).forEach(w => { const ph = phonyOf(w, 3); if (ph.length === 3) qs.push(mc('Which one is a real word?', w, ph, w + ' gets rid of vowels.')); });
    ws.slice(6, 10).forEach(w => qs.push({ t: 'build', w, why: w + ' dumps vowels from your rack.' }));
  }
  return { study, qs: shuffle(qs).slice(0, 12) };
}
function startLesson(id) { const l = LESSONS.find(x => x.id === id); if (!l) return; go('lesson', id); }
VIEWS.lesson = function (id) {
  const l = LESSONS.find(x => x.id === id); const L = buildLesson(l); const myAlive = alive;
  let p = 0, phase = 'study', queue = L.qs.map(q => ({ q, retry: false })), done = 0, first = 0, total = L.qs.length, combo = 0;
  const head = pct => '<div class="qtop"><button class="iconbtn" data-go="learn" aria-label="Close">' + ic('x') + '</button><div class="qbar"><i style="width:' + pct + '%"></i></div>' + (combo >= 3 ? '<span class="pill fire">' + ic('fire') + combo + '</span>' : '') + '</div>';
  function study() {
    const c = L.study[p]; if (!c) { phase = 'quiz'; return nextQ(); }
    let body = '';
    if (c.t === 'tip') body = '<div class="qcard" style="text-align:left;align-items:flex-start">' + (c.w ? wordH(c.w, 'sm') : '') + '<div class="q">' + c.h + '</div><div style="font-size:17px">' + c.b + '</div></div>';
    else if (c.t === 'word') body = '<div class="qcard">' + wordH(c.w) + '<div class="hint" style="font-size:17px">' + esc(c.m) + '</div></div>';
    else if (c.t === 'hook') body = '<div class="qcard">' + wordH(c.w) + '<div class="hint" style="font-size:17px">' + (c.side ? 'Add after: ' : 'Add in front: ') + '</div><div class="chips" style="justify-content:center">' + c.hk.map(h => '<span class="chip big" style="background:#0001">' + (c.side ? c.w + '<b style="color:#d9472f">' + h + '</b>' : '<b style="color:#d9472f">' + h + '</b>' + c.w) + '</span>').join('') + '</div></div>';
    // group word cards: show up to 6 words per screen for speed
    if (c.t === 'word') { const grp = []; let k = p; while (k < L.study.length && L.study[k].t === 'word' && grp.length < 6) grp.push(L.study[k++]); body = '<div class="card cream"><div style="display:flex;flex-direction:column;gap:12px">' + grp.map(g => '<div style="display:flex;align-items:center;gap:12px">' + wordH(g.w, 'sm') + '<span style="font-size:15.5px;color:#5a4a33">' + esc(g.m) + '</span></div>').join('') + '</div></div>'; c._n = grp.length; }
    $('#app').innerHTML = head(p / L.study.length * 30) + '<p class="mute" style="font-weight:900;margin:0 0 4px">' + (c.t === 'tip' ? 'Learn' : 'Study these') + '</p>' + body + '<button class="btn" id="nx">' + (p + (c._n || 1) >= L.study.length ? 'Start the quiz' : 'Next') + '</button>';
    $('#nx').onclick = () => { snd.tap(); p += c._n || 1; study(); };
  }
  function nextQ() {
    if (alive !== myAlive) return;
    if (!queue.length) return fin();
    const it = queue.shift(), q = it.q; let body = '';
    if (q.t === 'yn') body = '<div class="qcard">' + (it.retry ? '<span class="lvl" style="background:#ffd4cf;color:#6b1a12">Try again</span>' : '') + '<div class="hint">' + (q.stem ? 'Can you make a 7-letter word?' : 'Is this a real word?') + '</div>' + (q.stem ? '<div class="q">' + q.w + '</div>' : wordH(q.w)) + '</div><div class="opts yn"><button class="opt" data-a="1">' + ic('check', 'vertical-align:-4px;color:#23864f') + ' Yes</button><button class="opt" data-a="0">' + ic('x', 'vertical-align:-4px;color:#c4483d') + ' No</button></div>';
    else if (q.t === 'mc') body = '<div class="qcard">' + (it.retry ? '<span class="lvl" style="background:#ffd4cf;color:#6b1a12">Try again</span>' : '') + (q.sub ? wordH(q.sub, 'sm') : '') + '<div class="q">' + esc(q.q) + '</div></div><div class="opts">' + q.opts.map(o => '<button class="opt" data-a="' + esc(o) + '"' + (o.length > 8 ? ' style="font-size:16px"' : '') + '>' + esc(o) + '</button>').join('') + '</div>';
    else if (q.t === 'build') { body = '<div class="qcard">' + (it.retry ? '<span class="lvl" style="background:#ffd4cf;color:#6b1a12">Try again</span>' : '') + '<div class="hint">Unscramble the tiles into a word</div><div class="build" id="bd"></div><div class="pool" id="pl"></div></div><div class="row"><button class="btn ghost" id="clr">Clear</button><button class="btn ghost" id="giveup">Show me</button></div>'; }
    $('#app').innerHTML = head(30 + done / total * 70) + body;
    const answer = (right, el) => {
      $$('.opt').forEach(o => o.disabled = true);
      if (right) { done++; if (!it.retry) first++; combo++; snd.ok(Math.min(combo, 7)); buzz(12); if (el) el.classList.add('ok'); addXP(it.retry ? 2 : 5, el || $('.qcard')); if (combo === 3 || combo === 6 || combo === 10) { toast(combo + ' in a row!'); confetti(40, 0.3); } }
      else { if (combo >= 3) toast('Streak lost, keep going!'); combo = 0; snd.bad(); buzz([30, 30, 30]); if (el) el.classList.add('bad'); queue.push({ q, retry: true }); }
      if (q.t === 'mc') $$('.opt').forEach(o => { if (o.dataset.a === q.ans) o.classList.add('ok'); else if (o !== el) o.classList.add('dim'); });
      const f = document.createElement('div'); f.className = 'fb ' + (right ? 'good' : 'bad');
      f.innerHTML = '<h3>' + (right ? pick(['Correct!', 'Yes!', 'Lovely!', 'Spot on!']) : 'Not quite') + '</h3><p>' + esc(q.why || '') + (right ? '' : ' It will come back at the end.') + '</p><button class="btn ' + (right ? 'green' : '') + '" id="cont">Continue</button>';
      document.body.appendChild(f); $('#cont').onclick = () => { f.remove(); snd.tap(); nextQ(); };
    };
    if (q.t === 'yn') $$('.opt').forEach(o => o.onclick = () => answer((o.dataset.a === '1') === q.real, o));
    if (q.t === 'mc') $$('.opt').forEach(o => o.onclick = () => answer(o.dataset.a === q.ans, o));
    if (q.t === 'build') {
      const letters = shuffle([...q.w]); let tries = 0; if (letters.join('') === q.w && q.w.length > 2) letters.reverse();
      const used = []; let fin2 = false; const draw = () => { if (!$('#bd') || fin2) return; $('#bd').innerHTML = used.map(k => tileH(letters[k])).join('') + [...Array(q.w.length - used.length)].map(() => '<span class="slot"></span>').join(''); $('#pl').innerHTML = letters.map((c, k) => '<button data-k="' + k + '">' + tileH(c, used.includes(k) ? 'used' : '') + '</button>').join(''); $$('#pl [data-k]').forEach(b => b.onclick = () => { const k = +b.dataset.k; if (used.includes(k)) return; used.push(k); snd.place(); draw(); if (used.length === q.w.length) { const w = used.map(i => letters[i]).join(''); const ok = w === q.w || (q.alt && q.alt.includes(w)) || (w.length >= 2 && WP.isWord(w) && w.length === q.w.length); if (ok) { fin2 = true; answer(true, $('#bd')); } else { tries++; snd.bad(); $('#bd').classList.add('shake'); setTimeout(() => { used.length = 0; draw(); }, 450); if (tries >= 2) toast('Tip: it starts with ' + q.w[0]); } } }); $('#bd').onclick = () => { if (used.length) { used.pop(); snd.pick(); draw(); } }; };
      draw(); $('#clr').onclick = () => { used.length = 0; draw(); }; $('#giveup').onclick = () => { if (fin2) return; fin2 = true; answer(false, null); };
    }
  }
  function fin() {
    const wasDone = !!S.done[l.id]; S.done[l.id] = 1; activity();
    const acc = total ? Math.round(first / total * 100) : 100; const xp = wasDone ? 10 : 25;
    const u = UNITS.find(x => x.id === l.unitId); if (u.badge && u.lessons.every(x => S.done[x.id])) badge(u.badge);
    save(); snd.win(); confetti(acc === 100 ? 220 : 130);
    const nl = nextLesson();
    $('#app').innerHTML = '<div class="center" style="padding-top:30px"><div class="rays">' + tileH(acc === 100 ? 'A' : 'B', '', false).replace('class="tile"', 'class="tile" style="width:110px;height:110px;font-size:62px"') + '</div><h1 style="font-size:34px;margin-top:10px">Lesson complete!</h1><p class="mute" style="font-size:17px">' + first + ' of ' + total + ' right first time · ' + acc + '%</p><div class="big" id="xpb">+' + xp + ' XP</div>' + (nl ? '<button class="btn" id="nl">Next: ' + nl.title + '</button>' : '') + '<button class="btn gold" id="pg">Use it in a game</button><button class="btn ghost" data-go="learn">Back to lessons</button></div>';
    addXP(xp, $('#xpb'));
    const b = $('#nl'); if (b) b.onclick = () => startLesson(nl.id);
    $('#pg').onclick = () => go('home');
  }
  study();
};

// ---------- PUZZLES: find the best move ----------
function seeded(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e6) / 1e6; }; }
function makePuzzle(rand) {
  for (let tries = 0; tries < 8; tries++) {
    const board = new Array(225).fill(null), bag = WP.newBag(rand); const racks = [bag.splice(0, 7), bag.splice(0, 7)]; const turns = 4 + Math.floor(rand() * 6);
    for (let t = 0; t < turns; t++) { const r = racks[t % 2]; const mv = WP.genMoves(board, r); const m = WP.aiChoose(mv, 0.6, rand); if (!m) break; m.placed.forEach(p => { board[p.i] = { ch: p.ch, b: p.b }; r.splice(r.indexOf(p.b ? '?' : p.ch), 1); }); while (r.length < 7 && bag.length) r.push(bag.pop()); }
    let rack = bag.splice(0, 7); if (rack.filter(c => c === '?').length > 1) continue;
    const mv = WP.genMoves(board, rack); if (mv.length < 12) continue;
    const words = new Set(); const uniq = mv.filter(m => { if (words.has(m.word)) return false; words.add(m.word); return true; });
    const best = uniq[0]; const pool = uniq.slice(1).filter(m => m.score < best.score);
    const opts = [best, pool[Math.floor(pool.length * 0.05)], pool[Math.floor(pool.length * 0.2)], pool[Math.floor(pool.length * 0.45)]].filter(Boolean);
    if (opts.length < 4 || new Set(opts.map(o => o.score)).size < 3) continue;
    return { board, rack, opts: shuffle(opts), best };
  }
  return null;
}
VIEWS.puzzles = function (arg) {
  const daily = arg === 'daily' && S.dailyDay !== today();
  let h = topbar() + '<h1>' + (daily ? 'Daily puzzle' : 'Best-move puzzles') + '</h1><p class="mute" style="margin:4px 0 10px">Which play scores the most? Tap a choice to see it on the board, then lock it in.</p><div id="pz"><div class="card center"><span class="thinking"><i></i><i></i><i></i></span> Setting up the board…</div></div>';
  $('#app').innerHTML = h; const myAlive = alive;
  setTimeout(() => {
    if (alive !== myAlive) return;
    const rand = daily ? seeded('wp-daily-' + today()) : Math.random;
    const P = makePuzzle(rand); if (!P) { $('#pz').innerHTML = '<div class="card">Could not make a puzzle. <button class="btn" data-go="puzzles">Try again</button></div>'; return; }
    let selI = -1;
    const draw = () => {
      const prev = selI >= 0 ? new Map(P.opts[selI].placed.map(p => [p.i, p])) : null;
      let b = '<div class="boardwrap"><div class="board">';
      for (let i = 0; i < 225; i++) { const pm = WP.PREM[i], t = P.board[i], pv = prev && prev.get(i); b += '<div class="cell ' + pm + '">' + (t ? '<div class="t' + (t.b ? ' b' : '') + '">' + t.ch + (t.b ? '' : '<sub>' + WP.tileVal(t.ch) + '</sub>') + '</div>' : pv ? '<div class="t new drop">' + pv.ch + (pv.b ? '' : '<sub>' + WP.tileVal(pv.ch) + '</sub>') + '</div>' : (pm ? '<span class="pm">' + (pm === 'ST' ? '★' : pm) + '</span>' : '')) + '</div>'; }
      b += '</div></div><div class="rackwrap"><div class="rack">' + P.rack.map(c => tileH(c, '', c === '?')).join('') + '</div></div>';
      b += '<div class="opts">' + P.opts.map((o, k) => '<button class="opt' + (k === selI ? ' ok' : '') + '" data-k="' + k + '" style="font-size:' + (o.word.length > 7 ? 16 : 20) + 'px">' + o.word + '</button>').join('') + '</div><button class="btn gold" id="lock"' + (selI < 0 ? ' disabled' : '') + '>Lock it in</button>';
      $('#pz').innerHTML = b; $$('#pz .cell').forEach(x => x.style.fontSize = Math.max(8, Math.min(14, x.getBoundingClientRect().width / 2.3)) + 'px');
      $$('#pz [data-k]').forEach(x => x.onclick = () => { selI = +x.dataset.k; snd.place(); draw(); });
      $('#lock').onclick = reveal;
    };
    const reveal = () => {
      const ch = P.opts[selI], ok = ch === P.best; S.puzzles++; if (ok) S.puzzleRight++; if (S.puzzleRight >= 10) badge('puzzle10');
      if (daily) { S.dailyDay = today(); S.dailyOk = ok; } activity(); save();
      ok ? (snd.win(), confetti(150)) : snd.bad();
      const sorted = P.opts.slice().sort((a, b) => b.score - a.score);
      $$('#pz .opt').forEach(x => { const o = P.opts[+x.dataset.k]; x.disabled = true; x.innerHTML = o.word + '<div style="font:900 14px Nunito Variable,system-ui;color:#5a4a33">' + o.score + ' pts' + (o === P.best ? ' · best' : '') + '</div>'; if (o === P.best) x.classList.add('ok'); else if (o === ch) x.classList.add('bad'); else x.classList.add('dim'); });
      selI = P.opts.indexOf(P.best);
      const prevMap = new Map(P.best.placed.map(p => [p.i, p])); $$('#pz .cell').forEach((c, i) => { const pv = prevMap.get(i); if (pv && !P.board[i]) c.innerHTML = '<div class="t new drop">' + pv.ch + (pv.b ? '' : '<sub>' + WP.tileVal(pv.ch) + '</sub>') + '</div>'; else if (!P.board[i] && c.querySelector('.t.new')) c.innerHTML = ''; });
      const xp = ok ? (daily ? 30 : 12) : 4; addXP(xp, $('#lock'));
      $('#lock').outerHTML = '<div class="card cream" style="margin-top:14px"><b class="disp" style="font-size:20px">' + (ok ? 'You found the best move!' : 'The best move was ' + P.best.word) + '</b><p style="margin:6px 0 0">' + P.best.word + ' scores ' + P.best.score + (P.best.placed.length === 7 ? ' including the 50 point bingo bonus' : '') + '. ' + (ok ? 'That is how champions think.' : 'Look for premium squares and words made in two directions.') + '</p></div><button class="btn" data-go="puzzles">Next puzzle</button>';
    };
    draw();
  }, 60);
};

// ---------- WORD FINDER (practice tool) ----------
VIEWS.lab = function () {
  $('#app').innerHTML = topbar() + '<h1>Word finder</h1><p class="mute" style="margin:4px 0 12px">Type your letters to see every word they make, best scores first. Use ? for a blank. Great for practice after a game.</p><input class="txt" id="lt" maxlength="12" placeholder="AERTSN?" autocapitalize="characters" autocomplete="off" spellcheck="false"><div class="row"><button class="btn" id="find">Find words</button><button class="btn ghost" id="chk">Is it a word?</button></div><div id="res" class="lab-res"></div>';
  const inp = $('#lt'); inp.oninput = () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z?]/g, ''); };
  $('#find').onclick = () => { const v = inp.value; if (v.length < 2) return toast('Type at least 2 letters'); snd.clack(4); const have = {}; for (const c of v) have[c] = (have[c] || 0) + 1; const realScore = w => { const h = Object.assign({}, have); let s = 0; for (const c of w) { if (h[c]) { h[c]--; s += WP.tileVal(c); } } return s; }; const ws = WP.anagrams(v, 2).map(w => ({ w, s: realScore(w) + (w.length === 7 ? 50 : 0) })).sort((a, b) => b.w.length - a.w.length || b.s - a.s); const by = {}; ws.forEach(x => (by[x.w.length] = by[x.w.length] || []).push(x)); $('#res').innerHTML = ws.length ? Object.keys(by).sort((a, b) => b - a).map(n => '<h2>' + n + ' letters <span class="mute" style="font-size:15px">(' + by[n].length + ')</span></h2><div class="chips">' + by[n].slice(0, 60).map(x => '<span class="chip big">' + x.w + ' <span class="mute" style="font-size:12px">' + x.s + '</span></span>').join('') + '</div>').join('') : '<div class="card">No words found.</div>'; addXP(1); };
  $('#chk').onclick = () => { const v = inp.value.replace(/\?/g, ''); if (v.length < 2) return toast('Type a word to check'); const ok = WP.isWord(v); ok ? snd.ok() : snd.bad(); $('#res').innerHTML = '<div class="card center">' + wordH(v) + '<h2 style="margin:12px 0 0;color:' + (ok ? '#8af0b6' : '#ffb0a8') + '">' + (ok ? 'Yes, that\'s a word!' : 'Not a word') + '</h2></div>'; };
  inp.onkeydown = e => { if (e.key === 'Enter') $('#find').click(); };
};

// ---------- ME ----------
VIEWS.me = function () {
  const l = LV(S.xp), acc = S.coachN ? Math.round(S.coachSum / S.coachN) : 0;
  $('#app').innerHTML = topbar() + '<div class="hello"><div class="avatar lg" style="background:#ff6f59">' + esc(S.name[0] ? S.name[0].toUpperCase() : '?') + '</div><div><h1>' + esc(S.name) + '</h1><div class="mute" style="font-weight:800">Level ' + l + ' · ' + title(l) + '</div></div></div>' +
    '<div class="stat" style="margin-top:14px"><div><b>' + S.wins + '/' + S.games + '</b><span>games won</span></div><div><b>' + S.bestScore + '</b><span>best game</span></div><div><b>' + (S.bestMove ? S.bestMove.s : 0) + '</b><span>best move' + (S.bestMove ? ' (' + esc(S.bestMove.w) + ')' : '') + '</span></div><div><b>' + acc + '%</b><span>move accuracy</span></div><div><b>' + S.bingos + '</b><span>bingos</span></div><div><b>' + S.streak + '</b><span>day streak · ' + S.freeze + ' freeze' + (S.freeze === 1 ? '' : 's') + '</span></div></div>' +
    '<h2>Badges</h2><div class="badges">' + BADGES.map(b => '<div class="bdg' + (S.badges[b[0]] ? '' : ' off') + '">' + tileH(b[3]) + '<div>' + b[1] + '</div><div class="mute" style="font-size:11.5px;font-weight:600">' + b[2] + '</div></div>').join('') + '</div>' +
    '<h2>Settings</h2><button class="btn ghost" id="rn">Change name</button><button class="btn ghost" id="bk">Back up progress</button><button class="btn ghost" id="rs">Restore from backup</button><button class="btn ghost" id="wipe" style="color:#ffb0a8">Reset everything</button><p class="mute center" style="font-size:13px;margin-top:18px">Word list: ENABLE (public domain) plus the newer official two-letter words. Some words in the official tournament lists may differ.</p>';
  $('#rn').onclick = () => { const v = prompt('Your name', S.name); if (v && v.trim()) { S.name = v.trim().slice(0, 14); save(); go('me'); } };
  $('#bk').onclick = () => { const code = btoa(unescape(encodeURIComponent(JSON.stringify(Object.assign({}, S, { game: null }))))); sheet('<h2 style="margin-top:0">Your backup code</h2><p class="mute">Copy this and keep it somewhere safe (like a note or a message to yourself).</p><textarea style="width:100%;height:120px;font-size:12px" readonly>' + code + '</textarea><button class="btn" data-c>Copy</button>', (e, d) => { if (e.target.closest('[data-c]')) { const t = $('textarea', d); t.select(); try { navigator.clipboard.writeText(code); } catch (x) { document.execCommand('copy'); } toast('Copied!'); } }); };
  $('#rs').onclick = () => { const v = prompt('Paste your backup code'); if (!v) return; try { const o = JSON.parse(decodeURIComponent(escape(atob(v.trim())))); if (!o || typeof o !== 'object' || typeof o.xp !== 'number') throw 0; localStorage.setItem(KEY, JSON.stringify(o)); S = load(); save(); toast('Progress restored!'); go('home'); } catch (e) { toast('That code didn\'t work.', true); } };
  $('#wipe').onclick = () => { if (confirm('Erase all progress? This cannot be undone.')) { const m = S.muted; localStorage.removeItem(KEY); S = load(); S.muted = m; save(); go('home'); } };
};
