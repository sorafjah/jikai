// 「見るだけ」の台本。1つの場面＝短い説明＋動き
import { P0 } from './util.js?v=20261224a';
export const STORY = { mag: ['磁石のまわりの磁界', 'N極からS極へ'], cur: ['電流がつくる磁界', '導線とコイル'], force: ['電流が受ける力', 'フレミングの左手の法則'], motor: ['モーターのしくみ', '整流子の働き'] };
export function steps(k, X) {
  const { field: f, swing: s, motor: m } = X.W, st = X.stage, T = (ms, fn, z) => st.tween(ms, e => { fn(e); st.touch(); }, z), lin = x => x;
  const F = (o, now = true) => f.set({ kind: 'bar', view: 'none', s: 1, stamps: [], probe: null, mark: null, tags: false, ends: false, ring: null, flat: false, amp: false, I: 0, ...o }, now), S = (o, now = true) => s.set({ cur: 1, mag: 1, amp: 2, on: false, hand: false, force: true, field: true, tags: true, ai: false, ghost: true, ...o }, now), M = (o, now = true) => m.set({ pol: 1, mag: 1, comm: true, I: 2, mode: 'hold', on: true, field: true, force: true, ai: true, tags: true, names: false, ex: 0, hi: null, ...o }, now);
  const turn = (w, a, b, ms = 3600) => T(ms, e => { w.yaw = a[0] + (b[0] - a[0]) * e; w.pitch = a[1] + (b[1] - a[1]) * e; });
  if (k === 'mag') return [
    { cap: '磁石の力がはたらく空間を「磁界」という。目には見えない。', set() { X.use('field', 'B'); f.view(-.5, .6); F({}); }, run: () => turn(f, [-.5, .6], [0, .95]) },
    { cap: '方位磁針のN極がさす向きが、その場所の「磁界の向き」。', set() { X.use('field', 'B'); f.view(0, .95); F({ probe: [-2.6, 0] }); }, run: async () => { await st.wait(500); const st0 = []; await T(6500, e => { const a = Math.PI - e * Math.PI; const x = 2.6 * Math.cos(a), z = -1.55 * Math.sin(a); if (!st0.some(p => Math.hypot(p[0] - x, p[1] - z) < .56)) { st0.push([x, z]); f.o.stamps = st0; f.build(); } f.move(x, z); }, lin); } },
    { cap: 'たくさんならべると、N極から出てS極に向かっていることがわかる。', set() { X.use('field', 'B'); f.view(0, .95); F({ view: 'comp' }); }, run: () => T(2600, e => { for (const c of f.C.values()) if (e < .35) { c.a = c.t + 1.6 * (1 - e / .35); c.nd.rotation.y = c.a; } }) },
    { cap: '磁界の向きをつないだ線が「磁力線」。磁石の外側では、N極からS極に向かう。', set() { X.use('field', 'B'); f.view(0, .95); F({ view: 'lines' }); }, run: () => turn(f, [0, 1.2], [0, .8]) },
    { cap: '磁界は、磁石のまわりに立体的に広がっている。磁力線の間隔がせまい所ほど、磁界が強い。', set() { X.use('field', 'B'); f.view(0, .8); F({ view: 'lines' }); }, run: () => turn(f, [0, .8], [-1.0, .32], 5200) },
  ];
  // 電流のボタンがある場面。o＝見せ方、I0＝はじめの電流
  const W = (o, I, now) => F({ kind: 'wire', I, ...o }, now), wv = () => { X.use('field', 'IB'); f.view(.25, .82); };
  const flow = (o, I, ask, done) => U => { let on = false; const ui = () => U.btns([[on ? '電流を止める' : '電流を流す', () => { on = !on; X.play(on ? 'mark' : 'tap'); F({ ...o, I: on ? I : 0 }, false); U.cap(on ? '電流が流れた。すると…' : ask); f.onField = () => on && U.cap(done); ui(); }]]); ui(); };
  const flip = (o, I, done) => U => { let g = 1; U.btns([['電流の向きを逆にする', () => { g = -g; X.play('swap'); F({ ...o, I: I * g }, false); U.cap('電流の向きが逆になった。すると…'); f.onField = () => U.cap(done); }]]); };
  if (k === 'cur') { const cw = '導線に電流を流すと、まわりの方位磁針はどうなるかな。', cc = 'コイルに電流を流すと、どんな磁界ができるかな。'; return [
    { cap: '導線に電流が流れていないとき、方位磁針のN極は北をさす。', set() { wv(); W({ view: 'both' }, 0); }, run: () => st.wait(1500) },
    { cap: cw, set() { wv(); W({ view: 'both' }, 0); }, act: flow({ kind: 'wire', view: 'both' }, 2, cw, '電流が流れると、導線のまわりに磁界ができる。形は、導線を中心とした「同心円」。') },
    { cap: '右ねじが進む向きに電流を流すと、ねじを回す向きに磁界ができる。', set() { wv(); W({ view: 'hand' }, 2); }, run: () => st.wait(4000) },
    { cap: '電流の向きを逆にすると、磁界の向きはどうなるかな。', set() { wv(); W({ view: 'both' }, 2); }, act: flip({ kind: 'wire', view: 'both' }, 2, '電流の向きを逆にすると、磁界の向きも逆になる。') },
    { cap: 'いまの電流は2\u00a0A。電流の大きさを変えると、磁界はどうなるかな。', set() { wv(); W({ view: 'lines', amp: true }, 2); }, act: U => { let I = 2; const go = d => () => { I += d; X.play('tap'); W({ view: 'lines', amp: true }, I, false); U.cap((d > 0 ? '電流を大きくすると、磁界は強くなる。磁力線の間隔がせまくなり、本数が多くなる。' : '電流を小さくすると、磁界は弱くなる。磁力線の間隔が広くなり、本数が少なくなる。')); ui(); }, ui = () => U.btns([['電流を小さくする', go(-1), I <= 1], ['電流を大きくする', go(1), I >= 3]]); ui(); } },
    { cap: cc, set() { X.use('field', 'IB'); f.view(.25, .8); F({ kind: 'coil', view: 'lines' }); }, act: flow({ kind: 'coil', view: 'lines' }, 2, cc, 'コイルの内部に、同じ向きの強い磁界ができる。外側は、棒磁石の磁界と似ている。') },
    { cap: '右手の4本の指を電流の向きに合わせると、親指の向きが、コイルの内部の磁界の向き。', set() { X.use('field', 'IB'); f.view(.1, .5); F({ kind: 'coil', view: 'hand', I: 2, tags: true }); }, act: flip({ kind: 'coil', view: 'hand', tags: true }, 2, '電流の向きを逆にすると、右手の向きも逆。磁界の向きも逆になる。') },
  ]; }
  // 電流の向き（c）と磁石の向き（m）を、自分で逆にする場面
  const both = (keys, done) => U => { let c = 1, g = 1, busy = false; const say = () => U.cap(c === g ? (c > 0 ? 'はじめの向きにもどった。' : done) : keys === 'cm' ? '片方だけ逆にすると、力の向きも逆になる。もう片方も逆にしてみよう。' : done);
    const B = { c: ['電流の向きを逆にする', () => { if (busy) return; c = -c; X.play('swap'); S({ on: true, cur: c, mag: g }, false); say(); }], m: ['N極とS極を入れかえる', async () => { if (busy) return; busy = true; X.play('swap'); S({ on: false, field: false, cur: c, mag: g }, false); await st.wait(500); await T(900, e => s.turn(e, g)); g = -g; S({ on: false, cur: c, mag: g }, false); await st.wait(500); busy = false; S({ on: true, cur: c, mag: g }, false); say(); }] }; U.btns([...keys].map(q => B[q])); };
  if (k === 'force') return [
    { cap: 'U字磁石の間に、導線をつるした。磁界の向きは、N極からS極。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ ghost: false }); }, run: () => turn(s, [.9, .42], [.52, .3]) },
    { cap: 'スイッチを入れて電流を流すと、導線はどうなるかな。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ ghost: false }); }, act: U => { let on = false; const ui = () => U.btns([[on ? 'スイッチを切る' : 'スイッチを入れる', () => { on = !on; X.play(on ? 'mark' : 'tap'); S({ on, ghost: false }, false); if (on) U.cap('電流を流すと、導線が動く。電流が、磁界から「力」を受けるから。'); ui(); }]]); ui(); } },
    { cap: '電流の向きを逆にすると、力の向きはどうなるかな。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ on: true }); }, act: both('c', '電流の向きを逆にすると、力の向きも逆になる。') },
    { cap: 'N極とS極を入れかえて、磁界の向きを逆にすると、力の向きはどうなるかな。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ on: true }); }, act: both('m', '磁界の向きを逆にしても、力の向きは逆になる。') },
    { cap: '電流の向きと磁界の向きを、両方とも逆にしてみよう。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ on: true }); }, act: both('cm', '電流と磁界の両方を逆にすると、力の向きは変わらない。') },
    { cap: '左手の中指を電流、人さし指を磁界に合わせると、親指が力の向き。「フレミングの左手の法則」という。', set() { X.use('swing', 'IBF'); s.view(.45, .32); S({ on: true, hand: true, tags: false }); }, run: () => turn(s, [.3, .3], [.6, .34], 4200) },
  ];
  const sp = async (a, b, ms) => T(ms, e => { m.th = -(a + (b - a) * e) * P0; m.lay(); }, lin);
  return [
    { cap: 'モーターは、磁石・コイル・整流子・ブラシなどでできている。', set() { X.use('motor', 'IBF'); m.fit = [3.95, 2.85]; m.view(.6, .42); m.th = 0; M({ on: false, field: false, names: true, ai: false, ex: 1 }); }, run: async () => { await st.wait(1800); await T(1800, e => M({ on: false, field: false, names: true, ai: false, ex: 1 - e }, false)); } },
    { cap: 'コイルに電流を流すと、どうなるかな。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.27, .34); m.th = 0; M({ on: false }); }, act: U => { const go = async () => { X.play('mark'); st.kill(); m.th = 0; M({ on: true, force: false }); U.cap('コイルに電流を流すと、左右の辺が、逆向きの力を受ける。だからコイルが回る。'); U.btns([['もう1回、電流を流す', go]]); await st.wait(900); M({}, false); await st.wait(1300); await sp(0, 62, 3200); }; U.btns([['電流を流す', go]]); } },
    { cap: '整流子がないと、半回転する前に力が回転をもどす向きになり、回り続けない。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.27, .34); m.th = 0; M({ comm: false }); }, run: async () => { await st.wait(700); M({ comm: false, mode: 'free' }, false); await st.wait(6500); } },
    { cap: '整流子のすき間がブラシにくると、電流が一度切れる。コイルは勢いで回り続ける。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.2, .3); m.th = -50 * P0; M({}); }, run: async () => { await sp(50, 90, 3000); await st.wait(1000); } },
    { cap: '半回転ごとに、整流子がコイルの電流の向きを切りかえる。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.2, .3); m.th = -90 * P0; M({}); }, run: async () => { await sp(90, 101, 900); X.play('mark'); await sp(101, 260, 5600); } },
    { cap: 'だから、いつも同じ向きに回す力がはたらき、回り続ける。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.27, .34); m.th = 0; M({ mode: 'free' }); }, run: () => st.wait(5000) },
  ];
}
