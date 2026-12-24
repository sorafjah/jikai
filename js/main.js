import { VERSION, CFG } from './cfg.js?v=20261224a'; import * as P from './phys.js?v=20261224a'; import { R, UI } from './text.js?v=20261224a'; import { clamp, setRuby } from './gl.js?v=20261224a'; import { makeEnv } from './models.js?v=20261224a';
import { Stage } from './stage.js?v=20261224a'; import { FieldWorld } from './field.js?v=20261224a'; import { SwingWorld } from './swing.js?v=20261224a'; import { MotorWorld } from './motor.js?v=20261224a';
import { TRY, GROUP, START, KEY } from './try.js?v=20261224a'; import { STORY, steps } from './watch.js?v=20261224a'; import { QUIZ, make, pool } from './quiz.js?v=20261224a'; import { sfx, wake, play } from './sfx.js?v=20261224a';
const $ = s => document.querySelector(s), on = (el, f) => el && el.addEventListener('click', f), panel = $('#panel'), dock = $('#dock'), menu = $('#menu');

// ───────── 拡大・スクロールしないようにする ─────────
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault()); let lastTap = 0; document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTap < 300 && !e.target.closest('button,.sld')) e.preventDefault(); lastTap = n; }, { passive: false }); document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false }); document.addEventListener('dblclick', e => e.preventDefault());

let fontOK = false; await Promise.race([Promise.all([400, 700].map(w => document.fonts.load(`${w} 20px "BIZ UDPGothic"`, '磁界電流力整流子NSアイ＋1'))).then(() => { fontOK = true; }), new Promise(r => setTimeout(r, 4000))]).catch(() => { });
const stage = new Stage($('#stage')); makeEnv(stage.r); const W = { field: new FieldWorld(), swing: new SwingWorld(), motor: new MotorWorld() }, S = { screen: 'home', mode: null, item: null, ruby: true };
if (!fontOK) document.fonts.ready.then(() => { setRuby(S.ruby); stage.touch(); });
const X = {
  W, S, stage, panel, dock, run: 0, api: {}, slider: null, playing: false, redraw: null, main: null, playFn: null, frame: null, play,
  now(s) { const n = $('#now span'), h = R(s); if (n.innerHTML !== h) n.innerHTML = h; },
  hint(i) { $('#hint').hidden = !i; if (i) $('#hint').innerHTML = UI[i]; },
  // 使う世界と、画面の左下に出す「矢印の見分け方」
  use(k, keys = '') { stage.main = W[k]; $('#lg').innerHTML = [...keys].map(c => `<span>${UI[KEY[c][0]]}${R(KEY[c][1])}</span>`).join(''); $('#rv').hidden = true; stage.fixed = false; stage.touch(); return W[k]; },
  mkSlider({ lo, hi, ticks = [], bg, on: cb }) {
    const el = document.createElement('div'); el.className = 'sld'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.innerHTML = '<div class="tr"></div><div class="kn"></div>'; if (bg) el.style.setProperty('--bg', bg); const kn = el.querySelector('.kn'); let v = lo, d = false; const pos = x => `calc(20px + (100% - 40px) * ${(x - lo) / (hi - lo)})`; for (const [x, n] of ticks) { const t = document.createElement('span'); t.className = 'tk'; t.style.left = pos(x); t.innerHTML = R(n); el.append(t); }
    const o = { el, put(x) { v = clamp(x, lo, hi); kn.style.left = pos(v); el.setAttribute('aria-valuenow', Math.round(v * 10) / 10); }, nudge(q) { const n = clamp(v + q * (hi - lo) / 30, lo, hi); o.put(n); cb(n); } }, ev = e => { const b = el.getBoundingClientRect(), n = lo + (hi - lo) * clamp((e.clientX - b.left - 20) / (b.width - 40), 0, 1); o.put(n); cb(n); };
    el.addEventListener('pointerdown', e => { d = true; el.setPointerCapture(e.pointerId); ev(e); e.preventDefault(); }); el.addEventListener('pointermove', e => d && ev(e)); for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { if (d) play('tap'); d = false; });
    el.setAttribute('aria-valuemin', lo); el.setAttribute('aria-valuemax', hi); el.setAttribute('aria-label', 'つまみ'); return o;
  },
  // 再生・つまみ・ひとつ進める
  playDock({ lo, hi, ticks, fmt, cap, on: cb, step }) {
    dock.innerHTML = `<button class="pp"></button><div class="val"><span></span><small>${R(cap)}</small></div>`; const val = dock.querySelector('.val span'); this.slider = this.mkSlider({ lo, hi, ticks, on: v => { this.stopPlay(); stage.kill(); this.hint(null); cb(v); } }); const p0 = this.slider.put; this.slider.put = v => { p0(v); const s = fmt(v); if (val.textContent !== s) val.textContent = s; }; dock.append(this.slider.el);
    const b = document.createElement('button'); b.className = 'stp'; b.innerHTML = R(step[0]); dock.append(b); on(b, () => { play('tap'); this.stopPlay(); if (stage.tw.length) return; step[1](); }); on(dock.querySelector('.pp'), () => { play('tap'); this.togglePlay(); }); this.paintPlay();
  },
  paintPlay() { const b = dock.querySelector('.pp'); if (b) { b.innerHTML = this.playing ? UI.pause : UI.play; b.setAttribute('aria-label', this.playing ? 'とめる' : '動かす'); } }, togglePlay() { stage.kill(); this.playing = !this.playing; this.paintPlay(); stage.touch(); }, stopPlay() { if (this.playing) { this.playing = false; this.paintPlay(); } },
  start(k) { clear(); S.mode = 'try'; S.item = k; show('play'); START[k](X); panel.scrollTop = 0; stage.resize(); if (X.redraw) X.redraw(); },
};
stage.onTick = dt => { if (S.screen !== 'play') return homeTick(dt); if (X.playing && X.playFn) { X.playFn(dt); return true; } if (X.frame && Math.abs(stage.main.om || 0) > .003) X.frame(); return false; };
$('#rv').innerHTML = UI.redo + `<span>${R('見る向きをもどす')}</span>`; stage.onDrag = () => { X.hint(null); $('#rv').hidden = false; }; stage.onGrab = () => X.hint(null); on($('#rv'), () => { play('tap'); $('#rv').hidden = true; stage.main.back(stage); });

// ───────── 上の帯 ─────────
$('#ver').textContent = VERSION; $('#back').innerHTML = UI.back; $('#help').innerHTML = UI.ask;
const paintTop = () => { $('#ruby').setAttribute('aria-pressed', S.ruby); $('#ruby em').textContent = S.ruby ? 'あり' : 'なし'; document.body.classList.toggle('norb', !S.ruby); $('#mute').innerHTML = sfx.on ? UI.sound : UI.mute; $('#mute').setAttribute('aria-label', sfx.on ? '音を消す' : '音を出す'); };
on($('#ruby'), () => { S.ruby = !S.ruby; paintTop(); setRuby(S.ruby); X.redraw && X.redraw(); stage.touch(); play('tap'); }); on($('#mute'), () => { sfx.on = !sfx.on; paintTop(); play('tap'); }); on($('#back'), back); on($('#help'), () => intro(0)); paintTop();
document.addEventListener('pointerdown', wake, true); document.addEventListener('pointerup', wake, true); new ResizeObserver(() => X.redraw && X.redraw()).observe(panel);

// ───────── 画面の行き来 ─────────
function clear() { X.run++; stage.kill(); stage.paused = !$('#intro').hidden; stage.lock = stage.fixed = false; stage.onTap = null; X.playing = false; X.playFn = X.redraw = X.main = X.slider = X.frame = null; X.api = {}; W.field.onProbe = W.field.onField = null; W.motor.fit = [2.9, 2.35]; X.hint(null); $('#rv').hidden = true; $('#lg').innerHTML = ''; panel.className = 'scroll'; panel.innerHTML = dock.innerHTML = ''; }
function show(s) { S.screen = s; document.body.dataset.s = s; $('#back').style.visibility = s === 'home' ? 'hidden' : 'visible'; menu.scrollTop = 0; if (s !== 'play') { stage.main = W.motor; homeSet(); } stage.resize(); }
// 入り口の後ろでは、本物のモーターが回っている
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; function homeSet() { const m = W.motor; m.fit = [2.6, 1.9]; m.view(.55, .34, 1); m.set({ pol: 1, mag: 1, comm: true, I: 1, mode: 'free', on: true, force: false, field: true, ai: false, tags: false, names: false, ex: 0, hi: null }, true); m.o.tags = false; if (calm) m.o.mode = 'hold'; m.lay(); stage.touch(); } function homeTick() { return !calm; }
const PIC = {}, img = k => `<img alt="" src="${PIC[k] || ''}">`, card = (k, p, n, s, q = '') => `<button class="card" data-k="${k}">${img(p)}${q}<strong>${R(n)}</strong><small>${R(s)}</small></button>`;
const MODE = { watch: ['見るだけ', '説明を見て進む'], try: ['さわって試す', '自分で動かす'], quiz: ['問題', '予想して確かめる'] }; const wireCards = f => menu.querySelectorAll('[data-k]').forEach(b => on(b, () => { play('tap'); f(b.dataset.k); }));
function home() { clear(); S.mode = S.item = null; menu.innerHTML = `<h1 class="logo">${R('磁界とモーター')}</h1><p class="lead">${R('見えない磁界と力の向きを、回して確かめる')}</p><div class="cards big3">${Object.keys(MODE).map(k => card(k, 'm:' + k, ...MODE[k], k === 'quiz' ? '<span class="q">？</span>' : '')).join('')}</div>`; X.now('入り口を1つえらぼう'); wireCards(topics); show('home'); }
function topics(m) {
  clear(); S.mode = m; S.item = null; if (m === 'try') menu.innerHTML = GROUP.map((g, i) => { const K = Object.keys(TRY).filter(k => TRY[k].g === i); return `<h2 class="gh"><span>${R(g)}</span></h2><div class="cards n${K.length}">${K.map(k => card(k, 't:' + k, TRY[k].name, TRY[k].sub)).join('')}</div>`; }).join(''); else { const Q = m === 'watch' ? STORY : QUIZ, K = Object.keys(Q); menu.innerHTML = `<div class="cards n${K.length}">${K.map(k => card(k, (m === 'watch' ? 'w:' : 'q:') + k, ...Q[k])).join('')}</div>`; }
  X.now({ watch: '見る内容をえらぼう', try: '試す内容をえらぼう', quiz: '問題の内容をえらぼう' }[m]); wireCards(k => m === 'try' ? X.start(k) : m === 'watch' ? watch(k) : quiz(k)); show('pick');
}
function back() { play('tap'); if (S.screen === 'play') topics(S.mode); else home(); }

// ───────── 見るだけ ─────────
function watch(k) {
  clear(); S.mode = 'watch'; S.item = k; show('play'); const L = steps(k, X), run = X.run; let i = 0, tok = 0;
  panel.innerHTML = `<div class="box full"><div class="steps">${L.map(() => '<i></i>').join('')}</div><p class="wcap"></p></div><div class="acts full"></div><div class="wbtn full"><button data-w="p">${UI.prev}<span>${R('前へ')}</span></button><button data-w="r">${UI.redo}<span>${R('もう1回')}</span></button><button data-w="n" class="go"></button></div>`;
  const cap = panel.querySelector('.wcap'), nx = panel.querySelector('.go'), pv = panel.querySelector('[data-w=p]');
  // 場面の中のボタン：電流を流す・逆にするなどは、自分でおして進める
  const ab = panel.querySelector('.acts'), num = () => `（${i + 1} / ${L.length}）`, U = {
    cap: s => { cap.innerHTML = R(s); }, btns(B) { ab.innerHTML = B.map(([n, , off]) => `<button class="btn blue"${off ? ' disabled' : ''}>${R(n)}</button>`).join(''); ab.querySelectorAll('button').forEach((b, j) => on(b, () => { X.now('動きを見よう' + num()); nx.classList.add('rdy'); B[j][1](); stage.touch(); })); },
  };
  const goTo = async n => { stage.kill(); const t = ++tok; i = n; const s = L[i]; cap.innerHTML = R(s.cap); panel.querySelectorAll('.steps i').forEach((d, j) => d.classList.toggle('on', j <= i)); pv.disabled = i === 0; nx.classList.remove('rdy'); nx.innerHTML = i === L.length - 1 ? UI.redo + `<span>${R('はじめから')}</span>` : UI.next + `<span>${R('次へ')}</span>`; X.now((s.act ? 'ボタンをおして、確かめよう' : '説明を読んで、動きを見よう') + num()); ab.innerHTML = ''; s.set(); stage.touch(); if (s.act) return s.act(U); await s.run(); if (run !== X.run || t !== tok) return; nx.classList.add('rdy'); };
  X.main = () => { play('tap'); return goTo(i === L.length - 1 ? 0 : i + 1); }; on(nx, X.main); on(pv, () => { play('tap'); goTo(Math.max(0, i - 1)); }); on(panel.querySelector('[data-w=r]'), () => { play('tap'); goTo(i); }); X.api.step = goTo; X.api.act = j => ab.children[j].click(); X.api.steps = L.length; stage.resize(); goTo(0);
}
// ───────── 問題 ─────────
function quiz(k, only) {
  clear(); S.mode = 'quiz'; S.item = k; show('play'); panel.classList.add('q'); const L = only || make(k, X), run = X.run, mk = []; let i = 0, miss = 0, done = false; stage.lock = true;
  const dots = () => `<div class="dots full"><span>${R(`問題${Math.min(i + 1, L.length)}`)}</span>${L.map((_, j) => `<i class="${mk[j] == null ? j === i ? 'cu' : '' : mk[j] ? 'ok' : 'ng'}">${mk[j] ? UI.check : ''}</i>`).join('')}</div>`;
  const ask = () => { stage.kill(); const q = L[i], o = q.o; miss = 0; done = false; q.scene(); panel.scrollTop = 0; panel.innerHTML = `${dots()}<div class="box full"><p class="qq">${R(q.q)}</p></div><div class="opts full ${q.one ? 'one' : ''}">${o.map((c, j) => `<button class="opt ${c.al ? 'nd' : c.i ? 'pt' : ''}" data-o="${j}" ${c.al ? `aria-label="${c.al}"` : ''}>${c.i || ''}${c.t ? `<span>${R(c.t)}</span>` : ''}</button>`).join('')}</div><div id="rs" class="full"></div>`; X.now('図を見て、答えを1つえらぼう'); panel.querySelectorAll('.opt').forEach(b => on(b, () => pick(+b.dataset.o, b))); stage.touch(); };
  const pick = async (j, b) => {
    if (done || b.disabled) return; const q = L[i], ok = q.o[j].ok, rs = panel.querySelector('#rs'); b.insertAdjacentHTML('afterbegin', `<span class="mk">${ok ? UI.check : UI.cross}</span>`); if (!ok) { miss++; b.classList.add('ng'); b.disabled = true; play('hmm'); if (miss < 2 && q.o.length > 2) { rs.innerHTML = `<div class="box res ng"><h3>${R('もう一度考えよう')}</h3></div>`; X.now('ほかの答えをえらぼう'); return; } } done = true; mk[i] = miss === 0; if (ok) play('good'); panel.querySelectorAll('.opt').forEach((c, n) => { c.disabled = true; if (!q.o[n].ok && n !== j) c.hidden = true; if (q.o[n].ok) { c.classList.add('ok'); if (n !== j) c.insertAdjacentHTML('afterbegin', `<span class="mk">${UI.check}</span>`); } }); panel.querySelectorAll('.opt.ok').forEach(c => c.style.opacity = 1); panel.querySelector('.dots').outerHTML = dots();
    rs.innerHTML = `<div class="box res ${ok ? 'ok' : 'ng'}"><h3>${ok ? 'せいかい！' : R('答えはこれ')}</h3><p class="note">${R(q.why)}</p></div><button class="btn" style="margin-top:9px">${R(i === L.length - 1 ? '結果を見る' : '次の問題')}</button>`; on(rs.querySelector('.btn'), () => X.main()); X.now('動きを見て、確かめよう'); panel.querySelector('.opts').classList.add('done'); stage.kill(); stage.fixed = false; q.check(); setTimeout(() => rs.scrollIntoView({ block: 'end' }), 30);
  };
  X.main = () => { if (!done) return; play('tap'); i++; if (i < L.length) ask(); else end(); }; X.api.pick = j => pick(j, panel.querySelectorAll('.opt')[j]); X.api.q = () => ({ i, n: L.length, ok: L[i] && L[i].o.findIndex(o => o.ok), text: L[i] && L[i].q });
  const end = () => { const n = mk.filter(Boolean).length; done = false; play('end'); panel.innerHTML = `<div class="box full" style="text-align:center"><p class="cap2">${R('1回で正解した数')}</p><p class="score">${n} / ${L.length}</p>${dots()}<p class="note"><b>${R(n === L.length ? 'ぜんぶ正解！ すばらしい。' : n >= 3 ? 'よく考えたね。' : '「さわって試す」で動かすと、わかりやすいよ。')}</b></p></div><button class="btn" id="ag">${R('もう一度、ちがう問題')}</button><button class="btn line" id="ot">${R('ほかの内容をえらぶ')}</button>`; X.now('おつかれさま。次にすることをえらぼう'); on($('#ag'), () => quiz(k)); on($('#ot'), () => topics('quiz')); }; ask(); stage.resize();
}
// ───────── 最初の説明 ─────────
function intro(p) {
  const box = $('#intro'); stage.paused = true; box.hidden = false; const kk = (c, t, s) => `<div class="kk"><span class="k">${UI[c]}</span>${R(t)}<small>${R(s)}</small></div>`; const Q = [
    ['この教材で、わかること', `<div class="tri"><div>${img('i:mag')}${R('見えない磁界の形')}</div><div>${img('i:swing')}${R('電流が受ける力')}</div><div>${img('i:motor')}${R('モーターが回るわけ')}</div></div>`, ''],
    ['3つの矢印を見分けよう', `<div class="tri">${kk('kI', '電流', '導線の上を動く')}${kk('kB', '磁界', '細い線の矢印')}${kk('kF', '力', '太い矢印')}</div>`, '方位磁針は、赤い矢のほうがN極。'],
    ['さわり方', `<div class="pic">${img('i:hand')}<div class="hand">${UI.hand}</div></div>`, '画面をなぞると、見る向きが変わる。<br>つまみやボタンで、電流や磁石を変える。'],
    ['3つの入り口', `<div class="tri">${['watch', 'try', 'quiz'].map(k => `<div>${img('m:' + k)}${R(MODE[k][0])}<small>${R(MODE[k][1])}</small></div>`).join('')}</div>`, '上の「いま」を見ると、することがわかる。'],
  ], [t, b, s] = Q[p], last = p === Q.length - 1;
  box.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="in scroll"><h2>${R(t)}</h2>${b}${s ? `<p>${R(s)}</p>` : ''}</div><div class="pg">${Q.map((_, i) => `<i class="${i === p ? 'on' : ''}"></i>`).join('')}</div><div class="foot"><button class="btn line" id="sk">${last ? R('最初にもどる') : 'とばす'}</button><button class="btn" id="nx">${last ? 'はじめる' : R('次へ')}</button></div></div>`;
  on($('#sk'), () => { wake(); play('tap'); last ? intro(0) : closeIntro(); }); on($('#nx'), () => { wake(); play('tap'); last ? closeIntro() : intro(p + 1); });
}
function closeIntro() { $('#intro').hidden = true; $('#intro').innerHTML = ''; stage.paused = false; stage.touch(); }

// ───────── カードの絵（本物の3Dを撮る）─────────
function makePics() {
  const { field: f, swing: s, motor: m } = W, sh = (k, w, fn, a = 480, b = 320) => { PIC[k] = stage.snap(w, a, b, fn); }, same = (k, ...L) => L.forEach(l => PIC[l] = PIC[k]);
  const F = (o, y, p, z = 1.1) => () => { f.view(y, p, z); f.set({ kind: 'bar', view: 'none', s: 1, stamps: [], probe: null, mark: null, tags: false, ends: false, ring: null, flat: false, amp: false, I: 0, ...o }, true); }, SW = (o, y = .52, p = .3, z = 1.15) => () => { s.view(y, p, z); s.set({ cur: 1, mag: 1, amp: 3, on: true, hand: false, force: true, field: true, tags: false, ai: false, ghost: true, ...o }, true); }, M = (o, th = .35, y = .5, p = .3, z = 1.1, fit = [2.75, 1.95]) => () => { m.view(y, p, z); m.fit = fit; m.th = th; m.set({ pol: 1, mag: 1, comm: true, I: 2, mode: 'hold', on: true, field: true, force: true, ai: false, tags: false, names: false, ex: 0, hi: null, ...o }, true); };
  sh('i:mag', f, F({ view: 'lines' }, -.3, .75), 480, 360); same('i:mag', 'w:mag', 'q:mag'); sh('t:mag', f, F({ view: 'comp' }, 0, .95)); sh('t:wire', f, F({ kind: 'wire', I: 2, view: 'comp' }, .3, .75)); sh('t:coil', f, F({ kind: 'coil', I: 2, view: 'lines' }, .25, .75)); same('t:wire', 'q:cur'); sh('w:cur', f, F({ kind: 'coil', I: 2, view: 'hand' }, .2, .5));
  sh('i:swing', s, SW({}), 480, 360); same('i:swing', 't:swing', 'w:force', 'q:force'); sh('i:motor', m, M({}), 480, 360); same('i:motor', 'w:motor', 'q:motor', 't:spin'); sh('t:parts', m, M({ ex: 1, on: false, field: false }, .5, .62, .42, 1, [3.6, 2.3])); sh('t:slow', m, w => { m.target.set(0, 0, 1.6); M({ field: false, force: false }, -.5, .3, .25, 1.75)(); }); m.target.set(0, -.3, .6);
  sh('m:watch', f, F({ kind: 'wire', I: 3, view: 'lines' }, .3, .75)); sh('m:try', m, M({}, .35)); sh('m:quiz', f, F({ kind: 'coil', I: 2 }, .2, .6)); sh('q:mix', s, SW({ on: false }, .8, .35)); sh('i:hand', f, F({ kind: 'coil', I: 2, view: 'comp' }, .3, .8), 640, 360); for (const w of [f, s, m]) w.zoom = 1;
}
makePics(); home();
// ───────── キーボード（PC用）─────────
document.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (!$('#intro').hidden) { if (k === 'Escape') closeIntro(); return; } const f = document.activeElement; if (f && f.classList.contains('sld') && ['ArrowLeft', 'ArrowRight'].includes(k)) { X.slider.nudge(k === 'ArrowRight' ? 1 : -1); e.preventDefault(); return; } if (S.screen === 'play' && k.startsWith('Arrow')) { if (!stage.fixed) { stage.main.drag(k === 'ArrowLeft' ? 24 : k === 'ArrowRight' ? -24 : 0, k === 'ArrowUp' ? 18 : k === 'ArrowDown' ? -18 : 0); stage.onDrag(); stage.touch(); } e.preventDefault(); } else if (k === ' ' && f === document.body && X.main) { X.main(); e.preventDefault(); } else if (k === 'Escape' && S.screen !== 'home') back(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) X.stopPlay(); });

// テスト用。針・導線・コイルの位置は、内部の状態（電流・角度など）から毎回計算している（3D上の座標をあとから動かしても戻る）
window.__game = { state: S, get frames() { return stage.frames; }, get camera() { return stage.main.cam; }, get entities() { return stage.main.scene.children; }, worlds: W, stage, X, phys: P, api: { tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) stage.tick(dt); stage.draw(); }, manual(v = true) { stage.manual = v; }, state: () => ({ ...S, playing: X.playing, tweens: stage.tw.length }), home, topics, tryIt: k => X.start(k), watch, quiz, quizPool: k => pool(X)[k], main: () => X.main && X.main(), closeIntro, act: () => X.api } };
stage.loop(); $('#boot').remove(); intro(0);
