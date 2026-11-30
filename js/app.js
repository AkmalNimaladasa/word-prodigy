// Word Prodigy app core: state, sound, UI helpers, home, game vs bots.
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => dkey(new Date());
function dayDiff(a, b) { const p = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); }

// ---------- state ----------
const KEY = 'wordprodigy.v1';
const DEF = { name: '', xp: 0, streak: 0, lastDay: '', freeze: 1, goalDay: '', goalXp: 0, muted: false, done: {}, beat: {}, stars: {}, badges: {}, games: 0, wins: 0, bingos: 0, bestScore: 0, bestMove: null, puzzles: 0, puzzleRight: 0, dailyDay: '', dailyOk: false, coachSum: 0, coachN: 0, game: null, seenIntro: false };
let S;
function load() { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; } if (typeof s !== 'object' || Array.isArray(s)) s = {}; const o = Object.assign({}, DEF); for (const k in DEF) if (k in s && (DEF[k] === null || typeof s[k] === typeof DEF[k])) o[k] = s[k]; if (s.game && typeof s.game === 'object') o.game = s.game; return o; }
S = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const LV = xp => Math.floor(Math.sqrt(xp / 30)) + 1, LVX = l => 30 * (l - 1) * (l - 1);
const TITLES = ['Tile Turner', 'Word Finder', 'Letter Lover', 'Board Climber', 'Point Hunter', 'Hook Spotter', 'Bingo Seeker', 'Triple Threat', 'Word Wizard', 'Tile Master', 'Word Prodigy'];
const title = l => TITLES[Math.min(TITLES.length - 1, Math.floor((l - 1) / 2))];
const GOAL = 60;
function activity() { const t = today(); if (S.lastDay === t) return; const g = S.lastDay ? dayDiff(S.lastDay, t) : 99; if (g === 1) S.streak++; else if (g > 1 && S.streak > 0 && S.freeze >= g - 1) { S.freeze -= g - 1; S.streak++; toast('A streak freeze saved your ' + S.streak + '-day streak!'); } else S.streak = 1; S.lastDay = t; if (S.streak % 7 === 0 && S.freeze < 2) { S.freeze++; toast('7 more days! You earned a streak freeze.'); } if (S.streak >= 7) badge('week'); save(); }
function addXP(n, el) { const before = LV(S.xp); S.xp += n; if (S.goalDay !== today()) { S.goalDay = today(); S.goalXp = 0; } const gb = S.goalXp; S.goalXp += n; save(); if (el) floatTxt('+' + n + ' XP', el); if (gb < GOAL && S.goalXp >= GOAL) setTimeout(() => { snd.win(); toast('Daily goal reached!'); confetti(80); }, 600); const after = LV(S.xp); if (after > before) setTimeout(() => levelUp(after), 900); }

// ---------- sound: warm wooden tiles + marimba chimes (synthesised) ----------
let AC = null, NB = null;
function ac() { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); const b = AC.createBuffer(1, AC.sampleRate * 0.3, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NB = b; } if (AC.state === 'suspended') AC.resume(); return AC; }
function knock(t, f, vol, dur) { const a = ac(); const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 3; s.buffer = NB; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(a.destination); s.start(t); s.stop(t + dur + 0.02); const o = a.createOscillator(), g2 = a.createGain(); o.frequency.setValueAtTime(f / 6, t); o.frequency.exponentialRampToValueAtTime(f / 12, t + dur); g2.gain.setValueAtTime(vol * 0.6, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g2); g2.connect(a.destination); o.start(t); o.stop(t + dur + 0.02); }
function mar(t, f, vol, dur) { const a = ac(); [1, 4, 10].forEach((h, k) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f * h; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol / (1 + k * 3), t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (1 + k)); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05); }); }
const M = n => 440 * Math.pow(2, (n - 69) / 12);
function sw(fn) { return (...a) => { if (S.muted) return; try { fn(ac().currentTime + 0.01, ...a); } catch (e) {} }; }
const snd = {
  tap: sw(t => knock(t, 2400, 0.25, 0.05)),
  pick: sw(t => knock(t, 3200, 0.3, 0.05)),
  place: sw(t => { knock(t, 1500, 0.55, 0.09); }),
  clack: sw((t, n) => { for (let i = 0; i < (n || 5); i++) knock(t + i * 0.055 + Math.random() * 0.02, 1300 + Math.random() * 900, 0.35, 0.06); }),
  ok: sw((t, k) => { const b = 72 + Math.min(k || 0, 7) * 2; [0, 4, 7].forEach((s, i) => mar(t + i * 0.07, M(b + s), 0.2, 0.5)); }),
  bad: sw(t => { mar(t, M(57), 0.22, 0.35); mar(t + 0.16, M(53), 0.22, 0.5); }),
  score: sw((t, n) => { const k = Math.min(10, Math.max(3, Math.round((n || 10) / 6))); for (let i = 0; i < k; i++) mar(t + i * 0.05, M(67 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i]), 0.16, 0.4); }),
  coin: sw(t => { mar(t, M(88), 0.18, 0.25); mar(t + 0.08, M(95), 0.18, 0.5); }),
  win: sw(t => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => mar(t + i * 0.09, M(n), 0.22, 0.8)); mar(t + 0.7, M(72), 0.15, 1.4); mar(t + 0.7, M(76), 0.15, 1.4); }),
  bingo: sw(t => { for (let r = 0; r < 3; r++) [72, 76, 79, 84].forEach((n, i) => mar(t + r * 0.32 + i * 0.07, M(n + r * 2), 0.2, 0.6)); [84, 88, 91, 96].forEach(n => mar(t + 1.05, M(n), 0.14, 1.6)); }),
  lose: sw(t => { [67, 64, 60, 55].forEach((n, i) => mar(t + i * 0.2, M(n), 0.18, 0.7)); }),
  whoosh: sw(t => { const a = ac(), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = NB; f.type = 'bandpass'; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3000, t + 0.25); g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); s.connect(f); f.connect(g); g.connect(a.destination); s.start(t); s.stop(t + 0.3); }),
  level: sw(t => { [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => mar(t + i * 0.06, M(n), 0.18, 0.6)); })
};
const buzz = p => { try { if (!S.muted && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
document.addEventListener('pointerdown', () => { if (!S.muted) try { ac(); } catch (e) {} }, { once: true });

// ---------- UI helpers ----------
const ICON = {
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>', book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4V4z"/><path d="M20 4h-6v16"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', fire: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"/>', bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>', sound: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="m17 9 4 6M21 9l-4 6"/>',
  shuffle: '<path d="M3 7h3c4 0 6 10 10 10h5M3 17h3c1.5 0 2.7-1.4 3.8-3.2M13 9.5C14 8 15 7 16 7h5M18 4l3 3-3 3M18 14l3 3-3 3"/>', back: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', swap: '<path d="M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="m5 12 5 5 9-10"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', play: '<path d="M7 4v16l13-8z"/>', trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M10 17h4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6M11 8v6"/>', flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>', download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13M12 8S10 3 7.5 4 9 8 12 8zm0 0s2-5 4.5-4S15 8 12 8z"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', share: '<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/>'
};
const ic = (n, st) => '<svg viewBox="0 0 24 24"' + (st ? ' style="' + st + '"' : '') + '>' + (ICON[n] || '') + '</svg>';
const tileH = (ch, cls, blank) => '<span class="tile' + (blank ? ' blank' : '') + (cls ? ' ' + cls : '') + '">' + (ch === '?' ? '' : ch) + (blank || ch === '?' ? '' : '<sub>' + WP.tileVal(ch) + '</sub>') + '</span>';
const wordH = (w, cls) => '<span class="word ' + (cls || '') + '">' + [...w].map(c => tileH(c)).join('') + '</span>';
function toast(t, bad) { let c = $('.toasts'); if (!c) { c = document.createElement('div'); c.className = 'toasts'; document.body.appendChild(c); } const d = document.createElement('div'); d.className = 'toast' + (bad ? ' bad' : ''); d.textContent = t; c.appendChild(d); setTimeout(() => d.remove(), 2400); }
function floatTxt(t, el, col) { const r = el.getBoundingClientRect ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0 }; const d = document.createElement('div'); d.className = 'float'; d.textContent = t; if (col) d.style.color = col; d.style.left = Math.max(8, Math.min(innerWidth - 120, r.left + r.width / 2 - 40)) + 'px'; d.style.top = Math.max(60, r.top - 10) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 1100); }
const cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); const cx = cv.getContext('2d'); let parts = [], raf = 0;
function confetti(n, y) { cv.width = innerWidth; cv.height = innerHeight; const cols = ['#ffc94a', '#ff6f59', '#3ec07a', '#9fd2ef', '#f6dca6', '#ffffff']; for (let i = 0; i < (n || 100); i++) parts.push({ x: innerWidth / 2 + (Math.random() - .5) * 160, y: innerHeight * (y || 0.35), vx: (Math.random() - .5) * 13, vy: -Math.random() * 13 - 4, s: Math.random() * 8 + 5, c: cols[i % cols.length], r: Math.random() * 6, vr: (Math.random() - .5) * .3, sq: Math.random() < .35, l: 0 }); if (!raf) raf = requestAnimationFrame(stepC); }
function stepC() { cx.clearRect(0, 0, cv.width, cv.height); parts = parts.filter(p => { p.vy += .42; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; p.l++; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; if (p.sq) { cx.fillStyle = '#f6dca6'; cx.fillRect(-p.s * .7, -p.s * .7, p.s * 1.4, p.s * 1.4); } else cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); return p.y < cv.height + 30 && p.l < 170; }); raf = parts.length ? requestAnimationFrame(stepC) : 0; }
function sheet(html, onclick) { const d = document.createElement('div'); d.className = 'sheet'; d.innerHTML = '<div>' + html + '</div>'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d) d.remove(); else if (onclick) onclick(e, d); }); return d; }
const BADGES = [['first', 'First win', 'Win a game', 'W'], ['bingo', 'Bingo!', 'Play all 7 tiles at once', 'B'], ['twos', 'Two-letter pro', 'Finish the two-letter unit', 'Q'], ['power', 'Power player', 'Finish the power tiles unit', 'Z'], ['big', 'Big scorer', 'Score 300+ in a game', 'X'], ['move50', 'Fifty-pointer', 'Score 50+ in one move', 'J'], ['puzzle10', 'Puzzle solver', 'Solve 10 best-move puzzles', 'P'], ['week', 'Seven days', 'A 7-day streak', 'S'], ['prof', 'Beat the Professor', 'Win against The Professor', 'K'], ['quill', 'Grandmaster', 'Win against Grandmaster Quill', 'G']];
function badge(id) { if (S.badges[id]) return; S.badges[id] = 1; save(); const b = BADGES.find(x => x[0] === id); if (b) setTimeout(() => { snd.coin(); toast('Badge earned: ' + b[1]); }, 400); }
function levelUp(l) { snd.level(); confetti(140); const d = document.createElement('div'); d.className = 'over'; d.innerHTML = '<div><div class="rays">' + tileH(String(l).length === 1 ? String.fromCharCode(64 + Math.min(26, l)) : 'L', '', false).replace('class="tile"', 'class="tile" style="width:110px;height:110px;font-size:62px"') + '</div><p class="mute" style="margin:6px 0 0;font-weight:900">LEVEL ' + l + '</p><h1 style="font-size:36px;color:var(--gold)">' + title(l) + '</h1><button class="btn gold">Keep playing</button></div>'; document.body.appendChild(d); $('button', d).onclick = () => d.remove(); }

// ---------- router ----------
let view = 'home', alive = 0;
const VIEWS = {};
function go(v, arg) { view = v; alive++; $$('.sheet,.coach,.over,.fb').forEach(x => x.remove()); document.body.className = 'view-' + v; const old = $('#app'), n = document.createElement('div'); n.id = 'app'; old.replaceWith(n); window.scrollTo(0, 0); tabs(); VIEWS[v](arg); }
function tabs() { const t = $('.tabs'); const L = [['home', 'Play', 'home'], ['learn', 'Learn', 'book'], ['puzzles', 'Puzzles', 'target'], ['lab', 'Word finder', 'search'], ['me', 'Me', 'user']]; t.innerHTML = L.map(x => '<button data-go="' + x[0] + '" class="' + (view === x[0] ? 'on' : '') + '">' + ic(x[2]) + x[1] + '</button>').join(''); }
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) { snd.tap(); go(g.dataset.go, g.dataset.arg); } const m = e.target.closest('[data-mute]'); if (m) { S.muted = !S.muted; save(); m.innerHTML = ic(S.muted ? 'mute' : 'sound'); if (!S.muted) snd.ok(); } });
function topbar() { const l = LV(S.xp); return '<div class="top"><span class="pill fire">' + ic('fire') + S.streak + '</span><span class="pill xp">' + ic('bolt') + S.xp + '</span><span class="sp"></span><button class="iconbtn" data-mute aria-label="Sound">' + ic(S.muted ? 'mute' : 'sound') + '</button></div>'; }

// ---------- opponents ----------
const BOTS = [
  ['Rosie', 'Just learning, very friendly', 0.12, '#e78ca5'], ['Bernard', 'Likes short words', 0.28, '#7aa6d8'], ['Auntie May', 'Plays every afternoon', 0.42, '#c79a5b'],
  ['Coach Theo', 'Knows his two-letter words', 0.55, '#5bb08a'], ['Priya', 'Hunts the triple squares', 0.66, '#b07ad8'], ['Captain Vic', 'Loves a big X play', 0.76, '#e0833f'],
  ['Madame Lexi', 'A club champion', 0.86, '#d8546a'], ['The Professor', 'Thinks two moves ahead', 0.93, '#4f6fb3'], ['Grandmaster Quill', 'The final boss', 0.985, '#2b2b2b']
];
const botUnlocked = i => i === 0 || !!S.beat[i - 1];

// ---------- HOME ----------
VIEWS.home = function () {
  if (!S.name) return intro();
  const l = LV(S.xp), from = LVX(l), to = LVX(l + 1), next = BOTS.findIndex((b, i) => !S.beat[i]), nb = next < 0 ? BOTS.length - 1 : next;
  const g = S.game && !S.game.over ? S.game : null;
  const goal = S.goalDay === today() ? S.goalXp : 0;
  let h = topbar() + '<div class="hello"><div class="avatar" style="background:#ff6f59">' + esc(S.name[0].toUpperCase()) + '</div><div style="flex:1;min-width:0"><h1>Hi ' + esc(S.name) + '!</h1><div class="mute" style="font-weight:800">Level ' + l + ' · ' + title(l) + '</div></div></div>' +
    '<div class="bar" style="margin:8px 0 2px"><i style="width:' + ((S.xp - from) / (to - from) * 100) + '%"></i></div><div class="mute" style="font-size:13.5px">' + (to - S.xp) + ' XP to level ' + (l + 1) + ' · today ' + Math.min(goal, GOAL) + ' / ' + GOAL + ' XP' + (goal >= GOAL ? ' ✓' : '') + '</div>';
  if (g) h += '<div class="card playcard"><div class="avatar" style="background:' + BOTS[g.bot][3] + '">' + BOTS[g.bot][0][0] + '</div><div class="who"><span class="mute" style="font-size:13px;font-weight:800">Game in progress</span><b>You ' + g.sc[0] + ' – ' + g.sc[1] + ' ' + BOTS[g.bot][0] + '</b></div></div><button class="btn green" id="resume">' + ic('play') + 'Continue game</button>';
  else h += '<div class="card playcard"><div class="avatar lg" style="background:' + BOTS[nb][3] + '">' + BOTS[nb][0][0] + '</div><div class="who"><span class="lvl">Opponent ' + (nb + 1) + ' of ' + BOTS.length + '</span><b>' + BOTS[nb][0] + '</b><span class="mute" style="font-size:14.5px">' + BOTS[nb][1] + '</span></div></div><button class="btn" data-play="' + nb + '">' + ic('play') + 'Play ' + BOTS[nb][0].split(' ')[0] + '</button>';
  const dailyDone = S.dailyDay === today();
  h += '<button class="card daily" data-go="puzzles" data-arg="daily"><span class="ic">' + ic(dailyDone ? 'check' : 'gift') + '</span><span style="flex:1"><b class="disp" style="font-size:18px;display:block">' + (dailyDone ? 'Daily puzzle solved' : 'Daily puzzle') + '</b><span class="mute" style="font-size:14.5px">' + (dailyDone ? 'New one tomorrow. Try a practice puzzle!' : 'Find the best move. +30 XP') + '</span></span></button>';
  const nextL = nextLesson();
  if (nextL) h += '<button class="card daily" data-lesson="' + nextL.id + '"><span class="ic" style="background:linear-gradient(#9fd2ef,#5aaad8);box-shadow:0 4px 0 #2f7fc1;color:#0b3550">' + ic('book') + '</span><span style="flex:1"><span class="mute" style="font-size:13px;font-weight:800">Next lesson · ' + nextL.unit + '</span><b class="disp" style="font-size:18px;display:block">' + nextL.title + '</b></span></button>';
  h += installCard() + '<h2>Opponents</h2><div class="ladder">' + BOTS.map((b, i) => { const un = botUnlocked(i), st = S.stars[i] || 0; return '<button class="rung' + (un ? '' : ' lock') + (i === nb && !g ? ' next' : '') + '" ' + (un ? 'data-play="' + i + '"' : '') + '><div class="avatar sm" style="background:' + b[3] + '">' + (un ? b[0][0] : ic('lock', 'width:18px;height:18px')) + '</div><div class="info"><b>' + b[0] + '</b><span class="mute" style="font-size:13.5px">' + (un ? b[1] : 'Beat ' + BOTS[i - 1][0] + ' to unlock') + '</span></div><span class="stars">' + '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i></span></button>'; }).join('') + '</div><p class="mute center" style="font-size:13.5px;margin-top:14px">Win by 50+ for two stars, 100+ for three.</p>';
  $('#app').innerHTML = h;
  $$('[data-play]').forEach(b => b.onclick = () => { snd.tap(); if (S.game && !S.game.over && !confirm('Start a new game? Your current game will be lost.')) return; newGame(+b.dataset.play); });
  const r = $('#resume'); if (r) r.onclick = () => go('game');
  $$('[data-lesson]').forEach(b => b.onclick = () => { snd.tap(); startLesson(b.dataset.lesson); });
  bindInstall();
};
function intro() {
  $('#app').innerHTML = '<div style="text-align:center;padding-top:30px"><div class="word" style="justify-content:center">' + [...'PRODIGY'].map(c => tileH(c)).join('') + '</div><h1 style="font-size:38px;margin-top:22px">Word Prodigy</h1><p style="font-size:18px">Learn the words that score big, then beat every opponent on the board.</p><div class="card cream" style="text-align:left"><b class="disp" style="font-size:19px">What should we call you?</b><input class="txt" id="nm" maxlength="14" placeholder="Your name" style="text-transform:none;letter-spacing:0;margin-top:10px" autocomplete="given-name"><button class="btn" id="go">Let\'s play</button></div><p class="mute" style="font-size:14px">Works offline. Your progress stays on this phone.</p></div>';
  const go2 = () => { const v = $('#nm').value.trim(); if (!v) { $('#nm').focus(); return; } S.name = v.slice(0, 14); save(); snd.win(); confetti(120); go('home'); setTimeout(() => toast('Tip: start with the two-letter words in Learn. They win games!'), 900); };
  $('#go').onclick = go2; $('#nm').onkeydown = e => { if (e.key === 'Enter') go2(); };
}
// install
let deferred = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; const w = $('#instwrap'); if (w) w.innerHTML = installInner(); bindInstall(); });
const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installInner = () => standalone() ? '' : '<div class="card install">' + ic('download') + '<div style="flex:1"><b>Put Word Prodigy on your home screen</b><div class="mute" style="font-size:14px">Opens like an app, works offline</div></div><button class="btn gold" id="inst" style="width:auto;margin:0;padding:10px 16px;font-size:16px">Add</button></div>';
const installCard = () => '<div id="instwrap">' + installInner() + '</div>';
function bindInstall() { const b = $('#inst'); if (!b) return; b.onclick = () => { if (deferred) { deferred.prompt(); deferred.userChoice.then(() => { deferred = null; const w = $('#instwrap'); if (w) w.innerHTML = ''; }); return; } sheet('<h2 style="margin-top:0">Add to your home screen</h2>' + (isIOS() ? '<ol style="font-size:18px;line-height:1.7"><li>Open this page in <b>Safari</b></li><li>Tap the <b>Share</b> button ' + ic('share', 'vertical-align:-4px') + '</li><li>Tap <b>Add to Home Screen</b></li><li>Tap <b>Add</b></li></ol>' : '<ol style="font-size:18px;line-height:1.7"><li>Open this page in <b>Chrome</b></li><li>Tap the <b>⋮</b> menu at the top right</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b></li></ol>') + '<button class="btn" data-x>Got it</button>', (e, d) => { if (e.target.closest('[data-x]')) d.remove(); }); }; }

// ---------- GAME ----------
let G = null, sel = null, coachMoves = null, coachKey = '', hintShown = null, botBusy = false;
function newGame(bot) {
  const bag = WP.newBag();
  G = { bot, board: new Array(225).fill(null), bag, rack: [], opp: bag.splice(0, 7), sc: [0, 0], turn: 0, log: [], last: [], zeros: 0, hints: 3, over: false, coach: [], best: null, started: Date.now() };
  G.rack = bag.splice(0, 7).map((ch, k) => ({ ch, id: k, at: null, as: null }));
  G.turn = Math.random() < 0.5 ? 0 : 1; S.game = G; save(); snd.clack(8); go('game');
  if (G.turn === 1) setTimeout(botTurn, 1200); else setTimeout(() => toast('You go first!'), 400);
}
const placedTiles = () => G.rack.filter(t => t.at != null).map(t => ({ i: t.at, ch: t.ch === '?' ? t.as : t.ch, b: t.ch === '?', id: t.id }));
const rackLetters = () => G.rack.map(t => t.ch);
VIEWS.game = function () {
  G = S.game; if (!G) return go('home');
  sel = null; hintShown = null; G.rack.forEach(t => { if (t.at != null && G.board[t.at]) t.at = null; });
  $('#app').innerHTML = '<div class="gbar"><button class="iconbtn" id="gmenu" aria-label="Menu">' + ic('menu') + '</button><div class="sc" id="sc0"><div class="avatar sm" style="background:#ff6f59">' + esc(S.name[0].toUpperCase()) + '</div><div style="min-width:0"><div class="nm">You</div><b id="s0">' + G.sc[0] + '</b></div></div><div class="sc" id="sc1"><div class="avatar sm" style="background:' + BOTS[G.bot][3] + '">' + BOTS[G.bot][0][0] + '</div><div style="min-width:0"><div class="nm">' + BOTS[G.bot][0] + '</div><b id="s1">' + G.sc[1] + '</b></div></div><div class="bag"><b id="bagn">' + G.bag.length + '</b>in bag</div></div>' +
    '<div class="boardwrap" id="bw"><div class="board" id="board"></div></div><div class="lastmove" id="lm"></div>' +
    '<div class="rackwrap"><div class="rack" id="rack"></div></div>' +
    '<div class="gacts"><button class="gact" id="shuf">' + ic('shuffle') + 'Shuffle</button><button class="gact" id="recall">' + ic('back') + 'Recall</button><button class="gact" id="swap">' + ic('swap') + 'Swap</button><button class="gact" id="hint">' + ic('bulb') + 'Hint <span id="hn">' + G.hints + '</span></button><button class="gact play" id="playb" disabled>Play</button></div>';
  drawBoard(); drawRack(); updTurn(); lastMoveTxt();
  $('#shuf').onclick = () => { snd.clack(6); const free = G.rack.filter(t => t.at == null), placed = G.rack.filter(t => t.at != null); G.rack = shuffle(free).concat(placed); sel = null; drawRack(); save(); };
  $('#recall').onclick = recall; $('#swap').onclick = swapSheet; $('#hint').onclick = hint; $('#playb').onclick = playMove;
  $('#gmenu').onclick = () => sheet('<h2 style="margin-top:0">Game menu</h2><button class="btn ghost" style="color:var(--ink);background:#0001" data-a="zoom">' + ic('zoom') + 'Zoom board ' + ($('#bw').classList.contains('zoom') ? 'out' : 'in') + '</button><button class="btn ghost" style="color:var(--ink);background:#0001" data-a="pass">Pass this turn</button><button class="btn ghost" style="color:var(--ink);background:#0001" data-a="tiles">Tiles left to play</button><button class="btn" data-a="quit">Resign game</button><button class="btn gold" data-a="home">Back to home (game is saved)</button>', (e, d) => { const a = e.target.closest('[data-a]'); if (!a) return; d.remove(); const k = a.dataset.a; if (k === 'zoom') { $('#bw').classList.toggle('zoom'); } else if (k === 'pass') { if (G.turn === 0 && !G.over && confirm('Pass your turn?')) { recall(); G.zeros++; logMove(0, 'passed', 0); endTurnCheck(); } } else if (k === 'quit') { if (confirm('Resign this game?')) { G.sc[0] = Math.min(G.sc[0], G.sc[1] - 1); finish(true); } } else if (k === 'home') go('home'); else if (k === 'tiles') unseenSheet(); });
  if (G.turn === 1 && !G.over && !botBusy) setTimeout(botTurn, 600);
  if (G.turn === 0) prepCoach();
};
function updTurn() { $('#sc0') && $('#sc0').classList.toggle('turn', G.turn === 0); $('#sc1') && $('#sc1').classList.toggle('turn', G.turn === 1); }
function lastMoveTxt(html) { const e = $('#lm'); if (!e) return; if (html != null) { e.innerHTML = html; return; } const l = G.log[G.log.length - 1]; e.innerHTML = l ? (l.p ? esc(BOTS[G.bot][0]) : 'You') + ' ' + (l.w ? 'played <b>' + l.w + '</b> for <b>' + l.s + '</b>' : l.t) : (G.turn === 0 ? 'Drag tiles onto the board, or tap a tile then tap a square.' : ''); }
function drawBoard() {
  const b = $('#board'); if (!b) return; const pl = new Map(placedTiles().map(p => [p.i, p])); const last = new Set(G.last || []);
  const hs = hintShown ? new Map(hintShown.map(p => [p.i, p])) : null;
  let h = '';
  for (let i = 0; i < 225; i++) {
    const pm = WP.PREM[i], t = G.board[i], p = pl.get(i), hh = hs && hs.get(i);
    let inner = '';
    if (t) inner = '<div class="t' + (t.b ? ' b' : '') + (last.has(i) ? ' last' : '') + '">' + t.ch + (t.b ? '' : '<sub>' + WP.tileVal(t.ch) + '</sub>') + '</div>';
    else if (p) inner = '<div class="t new' + (p.b ? ' b' : '') + '" data-pid="' + p.id + '">' + p.ch + (p.b ? '' : '<sub>' + WP.tileVal(p.ch) + '</sub>') + '</div>';
    else if (hh) inner = '<div class="t hint">' + hh.ch + '</div>';
    else if (pm) inner = '<span class="pm">' + (pm === 'ST' ? ic('star', 'width:70%;height:70%;fill:#7b2c25;stroke:none') : pm) + '</span>';
    h += '<div class="cell ' + pm + '" data-i="' + i + '">' + inner + '</div>';
  }
  b.innerHTML = h; fitPrem();
  b.onclick = e => { const c = e.target.closest('.cell'); if (!c || G.turn !== 0 || G.over) return; const i = +c.dataset.i; const nt = e.target.closest('.t.new'); if (nt) { const t = G.rack.find(x => x.id === +nt.dataset.pid); if (t) { t.at = null; t.as = null; snd.pick(); after(); } return; } if (G.board[i]) return; if (sel != null) { const t = G.rack.find(x => x.id === sel); if (t) placeTile(t, i); } };
  // drag tiles already placed this turn
  $$('.t.new', b).forEach(el => el.addEventListener('pointerdown', e => startDrag(e, +el.dataset.pid, el)));
  updPlay();
}
function fitPrem() { const c = $('.cell'); if (!c) return; const w = c.getBoundingClientRect().width; const fs = Math.max(8, Math.min(14, w / 2.3)); $('#board').style.setProperty('font-size', fs + 'px'); $$('.cell', $('#board')).forEach(x => x.style.fontSize = fs + 'px'); }
window.addEventListener('resize', () => { if (view === 'game') fitPrem(); });
function drawRack() {
  const r = $('#rack'); if (!r) return; let h = '';
  G.rack.forEach(t => { if (t.at != null) return; h += '<span class="tile' + (t.ch === '?' ? ' blank' : '') + (sel === t.id ? ' sel' : '') + '" data-id="' + t.id + '">' + (t.ch === '?' ? '' : t.ch) + (t.ch === '?' ? '' : '<sub>' + WP.tileVal(t.ch) + '</sub>') + '</span>'; });
  const n = G.rack.filter(t => t.at != null).length; for (let k = 0; k < n; k++) h += '<span class="gap"></span>';
  r.innerHTML = h;
  $$('.tile', r).forEach(el => el.addEventListener('pointerdown', e => startDrag(e, +el.dataset.id, el)));
}
function after() { save(); drawBoard(); drawRack(); }
function placeTile(t, i) {
  if (G.board[i] || placedTiles().some(p => p.i === i)) return;
  hintShown = null;
  const done = () => { t.at = i; sel = null; snd.place(); buzz(8); after(); const el = $('.cell[data-i="' + i + '"] .t'); if (el) el.classList.add('drop'); };
  if (t.ch === '?') blankSheet(L => { t.as = L; done(); }); else done();
}
function blankSheet(cb) { const d = sheet('<h2 style="margin-top:0">Choose a letter for your blank</h2><p class="mute" style="margin:0">A blank can be any letter, but scores 0.</p><div class="letters">' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(L => '<button data-l="' + L + '">' + tileH(L, '', true) + '</button>').join('') + '</div>', (e, dd) => { const b = e.target.closest('[data-l]'); if (b) { dd.remove(); cb(b.dataset.l); } }); }
// drag & drop
let drag = null;
function startDrag(e, id, el) {
  if (G.turn !== 0 || G.over) return;
  e.preventDefault(); const t = G.rack.find(x => x.id === id); if (!t) return;
  drag = { t, el, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, over: null };
  el.setPointerCapture && el.setPointerCapture(e.pointerId);
  const mv = ev => {
    if (!drag) return; const dx = ev.clientX - drag.x0, dy = ev.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) > 8) { drag.moved = true; snd.pick(); const g = document.createElement('div'); g.className = 'ghost'; const ch = t.ch === '?' ? (t.as || '') : t.ch; g.innerHTML = tileH(ch || '?', '', t.ch === '?'); document.body.appendChild(g); drag.ghost = g; el.style.opacity = '.25'; }
    if (drag.moved) { drag.ghost.style.left = ev.clientX + 'px'; drag.ghost.style.top = ev.clientY + 'px'; const u = document.elementFromPoint(ev.clientX, ev.clientY - 30); const c = u && u.closest('.cell'); if (drag.over && drag.over !== c) drag.over.classList.remove('over'); if (c && !G.board[+c.dataset.i]) { c.classList.add('over'); drag.over = c; } else drag.over = null; }
  };
  const up = ev => {
    el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    const d = drag; drag = null; if (!d) return;
    if (d.ghost) d.ghost.remove(); el.style.opacity = '';
    if (!d.moved) { // tap
      if (t.at != null) { t.at = null; t.as = null; snd.pick(); after(); return; }
      sel = sel === t.id ? null : t.id; snd.tap(); drawRack(); return;
    }
    if (d.over) { d.over.classList.remove('over'); const i = +d.over.dataset.i; if (t.at != null) { t.at = null; } placeTile(t, i); return; }
    const u = document.elementFromPoint(ev.clientX, ev.clientY); if (u && u.closest('.rackwrap') && t.at != null) { t.at = null; t.as = null; snd.pick(); after(); return; }
    drawBoard(); drawRack();
  };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function recall() { if (!G) return; G.rack.forEach(t => { t.at = null; t.as = null; }); sel = null; hintShown = null; snd.clack(3); after(); }
function updPlay() {
  const b = $('#playb'); if (!b) return; const pl = placedTiles(); $$('.bub').forEach(x => x.remove());
  if (G.turn !== 0 || G.over) { b.disabled = true; b.innerHTML = G.over ? 'Game over' : '<span style="font-size:14px">' + esc(BOTS[G.bot][0].split(' ').pop()) + '\'s turn</span> <span class="thinking"><i></i><i></i><i></i></span>'; return; }
  if (!pl.length) { b.disabled = true; b.textContent = 'Play'; return; }
  const r = WP.evaluate(G.board, pl);
  const lastI = pl.reduce((a, p) => Math.max(a, p.i), 0), cell = $('.cell[data-i="' + lastI + '"]'), bw = $('#bw');
  if (r.ok) { b.disabled = false; b.innerHTML = 'Play ' + r.score; if (cell && bw) { const cr = cell.getBoundingClientRect(), br = bw.getBoundingClientRect(); const d = document.createElement('div'); d.className = 'bub'; d.textContent = r.score; d.style.left = Math.min(br.width - 40, cr.right - br.left + 4) + 'px'; d.style.top = Math.max(18, cr.top - br.top - 6) + 'px'; bw.appendChild(d); } }
  else { b.disabled = true; b.textContent = r.bad && r.bad.length ? 'Not a word' : 'Play'; if (r.bad && r.bad.length && cell && bw) { const cr = cell.getBoundingClientRect(), br = bw.getBoundingClientRect(); const d = document.createElement('div'); d.className = 'bub bad'; d.textContent = '?'; d.style.left = (cr.right - br.left) + 'px'; d.style.top = (cr.top - br.top) + 'px'; bw.appendChild(d); } }
}
// coach: compute best moves for her rack at the start of her turn (in idle time)
function prepCoach() { const k = G.log.length + ':' + rackLetters().join(''); if (coachKey === k && coachMoves) return; coachMoves = null; coachKey = k; const myAlive = alive; setTimeout(() => { if (alive !== myAlive || !G || G.turn !== 0) return; try { coachMoves = WP.genMoves(G.board, rackLetters()); } catch (e) { coachMoves = []; } }, 60); }
function getCoach() { if (!coachMoves || coachKey !== G.log.length + ':' + rackLetters().join('')) { coachKey = G.log.length + ':' + rackLetters().join(''); coachMoves = WP.genMoves(G.board, rackLetters()); } return coachMoves; }
function hint() {
  if (G.turn !== 0 || G.over) return;
  if (G.hints <= 0) { toast('No hints left this game. Puzzles are great practice!'); return; }
  const mv = getCoach(); if (!mv.length) { toast('No word fits. Try swapping tiles.'); return; }
  recall(); G.hints--; save(); $('#hn').textContent = G.hints;
  const m = mv[0]; snd.ok(3);
  // put the tiles on the board for her
  const used = new Set();
  m.placed.forEach(p => { const t = G.rack.find(x => !used.has(x.id) && x.at == null && (p.b ? x.ch === '?' : x.ch === p.ch)); if (t) { used.add(t.id); t.at = p.i; if (p.b) t.as = p.ch; } });
  after(); toast('Best move: ' + m.word + ' for ' + m.score + '. Tap Play!');
}
function playMove() {
  if (G.turn !== 0 || G.over) return;
  const pl = placedTiles(); const r = WP.evaluate(G.board, pl); if (!r.ok) { snd.bad(); toast(r.err, true); return; }
  const mv = getCoach(), best = mv[0], pct = best ? Math.min(100, Math.round(r.score / best.score * 100)) : 100;
  pl.forEach(p => { G.board[p.i] = { ch: p.ch, b: p.b }; });
  G.rack = G.rack.filter(t => t.at == null); while (G.rack.length < 7 && G.bag.length) G.rack.push({ ch: G.bag.pop(), id: Date.now() % 1e6 + Math.random(), at: null, as: null });
  G.rack.forEach((t, k) => t.id = k);
  G.sc[0] += r.score; G.zeros = 0; G.last = pl.map(p => p.i); logMove(0, null, r.score, r.main);
  G.coach.push(pct); S.coachSum += pct; S.coachN++;
  if (!G.best || r.score > G.best.s) G.best = { w: r.main, s: r.score };
  if (r.score >= 50) badge('move50');
  activity(); save();
  snd.place(); setTimeout(() => snd.score(r.score), 120); buzz(20);
  const s0 = $('#s0'); if (s0) { floatTxt('+' + r.score, s0); countUp(s0, G.sc[0] - r.score, G.sc[0]); }
  if (r.bingo) { S.bingos++; badge('bingo'); bingoFx(r.main); }
  else if (r.score >= 30) { confetti(60, 0.4); toast(['Lovely!', 'Big score!', 'Beautiful play!', 'Wonderful!'][Math.random() * 4 | 0] + ' +' + r.score); }
  sel = null; hintShown = null; drawBoard(); drawRack(); $('#bagn').textContent = G.bag.length;
  showCoach(r, best, pct);
  if (!G.rack.length && !G.bag.length) return finish();
  G.turn = 1; save(); updTurn(); updPlay();
  setTimeout(botTurn, r.bingo ? 2200 : 1300);
}
function showCoach(r, best, pct) {
  $$('.coach').forEach(x => x.remove()); if (!best) return;
  const top = pct >= 98;
  const msg = top ? 'That was the best move on the board!' : pct >= 75 ? 'Great move! The top move was ' + best.word + ' for ' + best.score + '.' : 'Nice. The top move was ' + best.word + ' for ' + best.score + '.';
  const d = document.createElement('div'); d.className = 'coach';
  d.innerHTML = '<div class="hd"><div class="avatar sm" style="background:#3ec07a">' + ic('bulb', 'color:#fff') + '</div><b style="flex:1">' + (top ? 'Perfect!' : pct >= 75 ? 'Strong play' : 'Good play') + '</b><span class="disp" style="font-size:22px;color:' + (top ? '#23864f' : '#c08a10') + '">' + pct + '%</span></div><div class="meter"><i style="width:' + pct + '%"></i></div><div style="font-size:15.5px">' + msg + '</div>' + (top ? '' : '<div class="row"><button class="btn ghost" style="color:var(--ink);background:#0001;box-shadow:0 4px 0 #0002" data-a="show">Show me</button><button class="btn green" data-a="ok">Got it</button></div>') + (top ? '<div class="row"><button class="btn green" data-a="ok">Thanks!</button></div>' : '');
  document.body.appendChild(d);
  if (top) { snd.coin(); }
  d.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'ok') d.remove(); else { hintShown = best.placed.filter(p => !G.board[p.i] || true).filter(p => G.board[p.i] && G.board[p.i].ch === p.ch && G.last.includes(p.i) ? false : true); showBest(best); d.remove(); } };
  setTimeout(() => { if (d.isConnected && top) d.remove(); }, 4000);
}
function showBest(best) { // overlay the best move as blue ghost tiles for a few seconds (on squares now free)
  hintShown = best.placed.filter(p => !G.board[p.i]); drawBoard();
  lastMoveTxt('Top move was <b>' + best.word + '</b> for <b>' + best.score + '</b> (blue tiles' + (hintShown.length < best.placed.length ? ', some squares are now taken' : '') + ')');
  setTimeout(() => { hintShown = null; if (view === 'game') { drawBoard(); lastMoveTxt(); } }, 4500);
}
function countUp(el, a, b) { const t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(a + (b - a) * k); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function bingoFx(w) { snd.bingo(); confetti(140, 0.25); buzz([30, 40, 30, 40, 80]); const d = document.createElement('div'); d.className = 'bingo'; const tw = Math.min(50, Math.floor((innerWidth - 24) / w.length) - 4); d.innerHTML = wordH(w) + '<h1>BINGO! +50</h1>'; $$('.tile', d).forEach(t => { t.style.width = t.style.height = tw + 'px'; t.style.fontSize = Math.round(tw * .56) + 'px'; }); $('.word', d).style.justifyContent = 'center'; document.body.appendChild(d); setTimeout(() => d.remove(), 1900); }
function logMove(p, t, s, w) { G.log.push({ p, t, s, w }); if (G.log.length > 60) G.log.shift(); lastMoveTxt(); }
function botTurn() {
  if (!G || G.over || G.turn !== 1 || botBusy) return; botBusy = true; updPlay();
  const myG = G; const t0 = Date.now();
  setTimeout(() => {
    let moves = []; try { moves = WP.genMoves(myG.board, myG.opp); } catch (e) {}
    const m = WP.aiChoose(moves, BOTS[myG.bot][2]);
    const wait = Math.max(0, 900 + Math.random() * 800 - (Date.now() - t0));
    setTimeout(() => {
      botBusy = false; if (S.game !== myG || myG.over) return;
      if (!m) {
        if (myG.bag.length >= 7) { const k = Math.min(7, myG.opp.length); const out = myG.opp.splice(0, k); myG.bag.push(...out); myG.bag = shuffle(myG.bag); myG.opp.push(...myG.bag.splice(0, k)); logMove(1, 'swapped ' + k + ' tiles', 0); }
        else logMove(1, 'passed', 0);
        myG.zeros++; myG.last = []; snd.clack(4);
      } else {
        m.placed.forEach(p => { myG.board[p.i] = { ch: p.ch, b: p.b }; const j = myG.opp.indexOf(p.b ? '?' : p.ch); if (j >= 0) myG.opp.splice(j, 1); });
        while (myG.opp.length < 7 && myG.bag.length) myG.opp.push(myG.bag.pop());
        myG.sc[1] += m.score; myG.zeros = 0; myG.last = m.placed.map(p => p.i); logMove(1, null, m.score, m.word);
        snd.clack(m.placed.length);
        if (m.placed.length === 7) setTimeout(() => { snd.bingo(); toast(BOTS[myG.bot][0] + ' played a bingo! +50'); }, 300);
      }
      save();
      if (view === 'game') { drawBoard(); $$('.cell .t.last').forEach(x => x.classList.add('drop')); const s1 = $('#s1'); if (s1 && m) { floatTxt('+' + m.score, s1, '#ffd4cf'); countUp(s1, myG.sc[1] - m.score, myG.sc[1]); } $('#bagn').textContent = myG.bag.length; }
      if (m && !myG.opp.length && !myG.bag.length) return finish();
      endTurnCheck(1);
    }, wait);
  }, 50);
}
function endTurnCheck(who) {
  if (G.zeros >= 6) return finish();
  G.turn = who === 1 ? 0 : 1; save(); updTurn();
  if (G.turn === 1) setTimeout(botTurn, 900); else { prepCoach(); updPlay(); }
  if (G.turn === 0 && view === 'game') { recall(); }
}
function swapSheet() {
  if (G.turn !== 0 || G.over) return;
  if (G.bag.length < 7) { toast('You can only swap when 7 or more tiles are left in the bag.'); return; }
  recall(); const chosen = new Set();
  const d = sheet('<h2 style="margin-top:0">Swap tiles</h2><p class="mute" style="margin:0">Tap the tiles to throw back. You will skip this turn. Tip: swap away duplicates and awkward letters, keep S and blanks.</p><div class="rack swapsel" style="margin:16px 0;flex-wrap:wrap">' + G.rack.map((t, k) => '<button data-k="' + k + '">' + tileH(t.ch, '', t.ch === '?') + '</button>').join('') + '</div><button class="btn" data-a="go" disabled>Swap</button>', (e, dd) => {
    const b = e.target.closest('[data-k]'); if (b) { const k = +b.dataset.k; chosen.has(k) ? chosen.delete(k) : chosen.add(k); $('.tile', b).classList.toggle('sel'); snd.tap(); const g = $('[data-a=go]', dd); g.disabled = !chosen.size; g.textContent = chosen.size ? 'Swap ' + chosen.size + ' tile' + (chosen.size > 1 ? 's' : '') : 'Swap'; return; }
    if (e.target.closest('[data-a=go]') && chosen.size) { const out = [...chosen].map(k => G.rack[k].ch); G.rack = G.rack.filter((t, k) => !chosen.has(k)); G.bag.push(...out); G.bag = shuffle(G.bag); while (G.rack.length < 7) G.rack.push({ ch: G.bag.pop(), id: 0, at: null, as: null }); G.rack.forEach((t, k) => t.id = k); dd.remove(); G.zeros++; G.last = []; logMove(0, 'swapped ' + out.length + ' tiles', 0); snd.clack(out.length); drawRack(); drawBoard(); activity(); endTurnCheck(0); }
  });
}
function unseenSheet() { const c = {}; WP.DIST.forEach((n, l) => c[String.fromCharCode(65 + l)] = n); c['?'] = 2; G.board.forEach(t => { if (t) { const k = t.b ? '?' : t.ch; c[k]--; } }); G.rack.forEach(t => c[t.ch]--); const list = Object.keys(c).filter(k => c[k] > 0); sheet('<h2 style="margin-top:0">Tiles you haven\'t seen</h2><p class="mute" style="margin:0">These are in the bag or on ' + BOTS[G.bot][0] + '\'s rack.</p><div class="chips" style="margin-top:12px">' + list.map(k => '<span class="chip big" style="background:#0001">' + (k === '?' ? 'blank' : k) + ' ×' + c[k] + '</span>').join('') + '</div>'); }
function finish(resigned) {
  if (G.over) return; G.over = true;
  const myLeft = G.rack.reduce((a, t) => a + WP.tileVal(t.ch), 0), opLeft = G.opp.reduce((a, c) => a + WP.tileVal(c), 0);
  if (!resigned) { if (!G.rack.length) { G.sc[0] += opLeft; G.sc[1] -= opLeft; } else if (!G.opp.length) { G.sc[1] += myLeft; G.sc[0] -= myLeft; } else { G.sc[0] -= myLeft; G.sc[1] -= opLeft; } }
  const win = G.sc[0] > G.sc[1], margin = G.sc[0] - G.sc[1];
  const st = win ? (margin >= 100 ? 3 : margin >= 50 ? 2 : 1) : 0;
  const acc = G.coach.length ? Math.round(G.coach.reduce((a, b) => a + b, 0) / G.coach.length) : 0;
  S.games++; if (win) { S.wins++; S.beat[G.bot] = 1; badge('first'); if (G.bot === 7) badge('prof'); if (G.bot === 8) badge('quill'); }
  if ((S.stars[G.bot] || 0) < st) S.stars[G.bot] = st;
  if (G.sc[0] > S.bestScore) S.bestScore = G.sc[0]; if (G.sc[0] >= 300) badge('big');
  if (G.best && (!S.bestMove || G.best.s > S.bestMove.s)) S.bestMove = G.best;
  const xp = Math.round(G.sc[0] / 8) + (win ? 40 + st * 10 : 10);
  activity(); save();
  setTimeout(() => {
    win ? (snd.win(), confetti(260)) : snd.lose();
    const unlocked = win && G.bot + 1 < BOTS.length && !S.stars[G.bot + 1] && S.beat[G.bot];
    const d = document.createElement('div'); d.className = 'over';
    d.innerHTML = '<div><div class="rays"><div class="avatar lg" style="background:' + (win ? '#ff6f59' : BOTS[G.bot][3]) + '">' + (win ? esc(S.name[0].toUpperCase()) : BOTS[G.bot][0][0]) + '</div></div><h1 style="font-size:36px;color:var(--gold)">' + (win ? 'You won!' : resigned ? 'Game resigned' : 'So close!') + '</h1><div class="big" style="font-size:48px;margin:8px 0">' + G.sc[0] + ' – ' + G.sc[1] + '</div><div class="stars" style="font-size:34px">' + '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i></div>' +
      '<div class="stat" style="margin-top:14px"><div><b>' + acc + '%</b><span>move accuracy</span></div><div><b>' + (G.best ? G.best.s : 0) + '</b><span>best move' + (G.best ? ' (' + G.best.w + ')' : '') + '</span></div></div>' +
      (unlocked ? '<p style="font-weight:900;color:var(--gold)">New opponent unlocked: ' + BOTS[G.bot + 1][0] + '!</p>' : '') +
      '<button class="btn gold" data-a="again">' + (win && G.bot + 1 < BOTS.length ? 'Play ' + BOTS[G.bot + 1][0] : 'Rematch') + '</button><button class="btn ghost" data-a="home">Home</button></div>';
    document.body.appendChild(d);
    const xpEl = $('.big', d); setTimeout(() => addXP(xp, xpEl), 500);
    d.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; d.remove(); if (a.dataset.a === 'home') { S.game = null; save(); go('home'); } else { const nb = win && G.bot + 1 < BOTS.length ? G.bot + 1 : G.bot; S.game = null; newGame(nb); } };
  }, 900);
  updPlay();
}
