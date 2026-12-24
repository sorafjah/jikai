// 「見るだけ」の台本。1つの場面＝短い説明＋動き
import { P0 } from './util.js?v=20261223a';
export const STORY = { mag: ['磁石のまわりの磁界', 'N極からS極へ'], cur: ['電流がつくる磁界', '導線とコイル'], force: ['電流が受ける力', 'フレミングの左手の法則'], motor: ['モーターのしくみ', '整流子の働き'] };
export function steps(k, X) {
  const { field: f, swing: s, motor: m } = X.W, st = X.stage, T = (ms, fn, z) => st.tween(ms, e => { fn(e); st.touch(); }, z), lin = x => x;
  const F = (o, now = true) => f.set({ kind: 'bar', view: 'none', s: 1, stamps: [], probe: null, mark: null, tags: false, ends: false, ring: null, flat: false, I: 0, ...o }, now), S = (o, now = true) => s.set({ cur: 1, mag: 1, amp: 2, on: false, hand: false, force: true, field: true, tags: true, ai: false, ghost: true, ...o }, now), M = (o, now = true) => m.set({ pol: 1, mag: 1, comm: true, I: 2, mode: 'hold', on: true, field: true, force: true, ai: true, tags: true, names: false, ex: 0, hi: null, ...o }, now);
  const turn = (w, a, b, ms = 3600) => T(ms, e => { w.yaw = a[0] + (b[0] - a[0]) * e; w.pitch = a[1] + (b[1] - a[1]) * e; });
  if (k === 'mag') return [
    { cap: '磁石の力がはたらく空間を「磁界」という。目には見えない。', set() { X.use('field', 'B'); f.view(-.5, .6); F({}); }, run: () => turn(f, [-.5, .6], [0, .95]) },
    { cap: '方位磁針のN極がさす向きが、その場所の「磁界の向き」。', set() { X.use('field', 'B'); f.view(0, .95); F({ probe: [-2.6, 0] }); }, run: async () => { await st.wait(500); const st0 = []; await T(6500, e => { const a = Math.PI - e * Math.PI; const x = 2.6 * Math.cos(a), z = -1.55 * Math.sin(a); if (!st0.some(p => Math.hypot(p[0] - x, p[1] - z) < .56)) { st0.push([x, z]); f.o.stamps = st0; f.build(); } f.move(x, z); }, lin); } },
    { cap: 'たくさんならべると、N極から出てS極に向かっていることがわかる。', set() { X.use('field', 'B'); f.view(0, .95); F({ view: 'comp' }); }, run: () => T(2600, e => { for (const c of f.C.values()) if (e < .35) { c.a = c.t + 1.6 * (1 - e / .35); c.nd.rotation.y = c.a; } }) },
    { cap: '磁界の向きをつないだ線が「磁力線」。磁石の外側では、N極からS極に向かう。', set() { X.use('field', 'B'); f.view(0, .95); F({ view: 'lines' }); }, run: () => turn(f, [0, 1.2], [0, .8]) },
    { cap: '磁界は、磁石のまわりに立体的に広がっている。磁力線の間隔がせまい所ほど、磁界が強い。', set() { X.use('field', 'B'); f.view(0, .8); F({ view: 'lines' }); }, run: () => turn(f, [0, .8], [-1.0, .32], 5200) },
  ];
  if (k === 'cur') return [
    { cap: '導線に電流が流れていないとき、方位磁針のN極は北をさす。', set() { X.use('field', 'IB'); f.view(.3, .82); F({ kind: 'wire', view: 'comp' }); }, run: () => st.wait(1500) },
    { cap: '電流を流すと、導線のまわりに磁界ができる。形は、導線を中心とした「同心円」。', set() { X.use('field', 'IB'); f.view(.3, .82); F({ kind: 'wire', view: 'comp' }); }, run: async () => { await st.wait(700); F({ kind: 'wire', view: 'comp', I: 2 }, false); X.play('mark'); await st.wait(2600); F({ kind: 'wire', view: 'lines', I: 2 }, false); await st.wait(1200); } },
    { cap: '右ねじが進む向きに電流を流すと、ねじを回す向きに磁界ができる。', set() { X.use('field', 'IB'); f.view(.35, .55); F({ kind: 'wire', view: 'hand', I: 2 }); }, run: () => turn(f, [.35, .55], [.1, .8], 5000) },
    { cap: '電流の向きを逆にすると、磁界の向きも逆になる。', set() { X.use('field', 'IB'); f.view(.2, .85); F({ kind: 'wire', view: 'comp', I: 2 }); }, run: async () => { await st.wait(1300); X.play('swap'); F({ kind: 'wire', view: 'comp', I: -2 }, false); await st.wait(2800); } },
    { cap: '電流が大きいほど、導線に近いほど、磁界は強い。', set() { X.use('field', 'IB'); f.view(.2, .85); F({ kind: 'wire', view: 'lines', I: 1 }); }, run: async () => { await st.wait(900); F({ kind: 'wire', view: 'lines', I: 3 }, false); await st.wait(2200); } },
    { cap: 'コイルにすると、内部に同じ向きの強い磁界ができる。外側は、棒磁石の磁界と似ている。', set() { X.use('field', 'IB'); f.view(.3, .8); F({ kind: 'coil', view: 'lines', I: 2 }); }, run: () => turn(f, [.3, .95], [-.35, .55], 5000) },
    { cap: '右手の4本の指を電流の向きに合わせると、親指の向きが、コイルの内部の磁界の向き。', set() { X.use('field', 'IB'); f.view(.2, .5); F({ kind: 'coil', view: 'hand', I: 2, tags: true }); }, run: () => turn(f, [.2, .35], [-.15, .62], 4600) },
  ];
  if (k === 'force') return [
    { cap: 'U字磁石の間に、導線をつるした。磁界の向きは、N極からS極。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ ghost: false }); }, run: () => turn(s, [.9, .42], [.52, .3]) },
    { cap: 'スイッチを入れると、導線が動く。電流が、磁界から「力」を受けるから。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ ghost: false }); }, run: async () => { await st.wait(700); X.play('mark'); S({ on: true }, false); await st.wait(3800); } },
    { cap: '電流の向きを逆にすると、力の向きも逆になる。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ on: true }); }, run: async () => { await st.wait(1000); X.play('swap'); S({ on: true, cur: -1 }, false); await st.wait(3800); } },
    { cap: '磁界の向きを逆にしても、力の向きは逆になる。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ on: false, cur: 1, mag: 1 }); }, run: async () => { await st.wait(400); S({ field: false }, false); await T(900, e => s.turn(e, 1)); X.play('mark'); S({ on: true, mag: -1 }, false); await st.wait(3600); } },
    { cap: '電流と磁界の両方を逆にすると、力の向きは変わらない。', set() { X.use('swing', 'IBF'); s.view(.52, .3); S({ on: true }); }, run: async () => { await st.wait(1300); S({ on: false, field: false }, false); await st.wait(900); await T(800, e => s.turn(e, 1)); S({ on: false, cur: -1, mag: -1 }, false); await st.wait(500); X.play('mark'); S({ on: true, cur: -1, mag: -1 }, false); await st.wait(3000); } },
    { cap: '左手の中指を電流、人さし指を磁界に合わせると、親指が力の向き。「フレミングの左手の法則」という。', set() { X.use('swing', 'IBF'); s.view(.45, .32); S({ on: true, hand: true, tags: false }); }, run: () => turn(s, [.3, .3], [.6, .34], 4200) },
  ];
  const sp = async (a, b, ms) => T(ms, e => { m.th = -(a + (b - a) * e) * P0; m.lay(); }, lin);
  return [
    { cap: 'モーターは、磁石・コイル・整流子・ブラシなどでできている。', set() { X.use('motor', 'IBF'); m.fit = [3.95, 2.85]; m.view(.6, .42); m.th = 0; M({ on: false, field: false, names: true, ai: false, ex: 1 }); }, run: async () => { await st.wait(1800); await T(1800, e => M({ on: false, field: false, names: true, ai: false, ex: 1 - e }, false)); } },
    { cap: 'コイルに電流を流すと、左右の辺が、逆向きの力を受ける。だからコイルが回る。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.27, .34); m.th = 0; M({}); }, run: async () => { await st.wait(2200); await sp(0, 62, 3200); } },
    { cap: '整流子がないと、半回転する前に力が回転をもどす向きになり、回り続けない。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.27, .34); m.th = 0; M({ comm: false }); }, run: async () => { await st.wait(700); M({ comm: false, mode: 'free' }, false); await st.wait(6500); } },
    { cap: '整流子のすき間がブラシにくると、電流が一度切れる。コイルは勢いで回り続ける。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.2, .3); m.th = -50 * P0; M({}); }, run: async () => { await sp(50, 90, 3000); await st.wait(1000); } },
    { cap: '半回転ごとに、整流子がコイルの電流の向きを切りかえる。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.2, .3); m.th = -90 * P0; M({}); }, run: async () => { await sp(90, 101, 900); X.play('mark'); await sp(101, 260, 5600); } },
    { cap: 'だから、いつも同じ向きに回す力がはたらき、回り続ける。', set() { X.use('motor', 'IBF'); m.fit = [2.9, 2.35]; m.view(.27, .34); m.th = 0; M({ mode: 'free' }); }, run: () => st.wait(5000) },
  ];
}
