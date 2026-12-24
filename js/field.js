// 磁界の世界：棒磁石・直線の導線・コイル
import { T, V, Lines, Label, clamp } from './gl.js?v=20261224a'; import { CFG } from './cfg.js?v=20261224a'; import * as P from './phys.js?v=20261224a';
import { Lab, barMagnet, Compass, Cones, Arrows, Flow, Big, mesh, std, flat, group, tube, poly, rbox, rightHand, screw, turnArrow } from './models.js?v=20261224a';
const K = CFG.col, TAG = { px: 21, bg: '#ffffffee', pad: 9 }; const lab = (t, c, o = {}) => new Label(t, { ...TAG, color: c, border: c, ...o });
const RING = {
  bar: [[-2.5, 0], [2.5, 0], [-1.75, 1.15], [-1.75, -1.15], [0, 1.2], [0, -1.2], [1.75, 1.15], [1.75, -1.15], [-.9, 1.95], [.9, 1.95], [-.9, -1.95], [.9, -1.95]],
  wire: [0, 90, 180, 270].map(a => [1.71 * Math.cos(a * Math.PI / 180), 1.71 * Math.sin(a * Math.PI / 180)]),
  coil: [[0, 0], [-.95, 0], [.95, 0], [-2.6, 0], [2.6, 0], [0, 1.75], [0, -1.75], [1.75, 1.8], [-1.75, 1.8], [1.75, -1.8], [-1.75, -1.8]],
};
const flat3 = (L, y) => L.map(l => l.map(([x, z]) => [x, y, z]));
export class FieldWorld extends Lab {
  constructor() {
    super(-1.75); this.o = { kind: 'bar', I: 0, view: 'comp', s: 1, probe: null, stamps: [], mark: null }; this.I = this.Ic = 0; this.lag = 0; this.g = 1; this.rev = 1; this.C = new Map(); this.time = 0;
    // 棒磁石
    this.bar = group(this.magnet = barMagnet()); this.magnet.position.y = P.BAR.hy; this.desk = mesh(rbox(7.4, 5, .16, .3), std('#f8fafb', .75), 0, -.1, 0); this.desk.rotation.x = -Math.PI / 2; this.desk.castShadow = false;
    // 直線の導線
    const wm = std('#4a5563', .45); this.wire = group(mesh(new T.CylinderGeometry(.085, .085, 5.1, 20), std('#b0612e', .35, .5)), this.wf = new Flow(poly([[0, -2.4, 0], [0, 2.55, 0]]))); this.board = mesh(new T.CylinderGeometry(2.95, 2.95, .1, 72), std('#fbfdfd', .7, 0, { transparent: true, opacity: .9 }), 0, -.055, 0); this.wire.add(this.board);
    // コイル
    const hp = []; for (let i = 0; i <= 420; i++) hp.push(P.helix(i / 420)); const a = hp[0], b = hp.at(-1); this.coilPath = new T.CatmullRomCurve3([[a[0] - .28, -1.7, a[2] + .9], [a[0] - .28, -.9, a[2] + .75], [a[0] - .22, .2, a[2] + .35], [a[0] - .1, .86, a[2] - .02], ...hp.filter((_, i) => i > 6 && i < 414 && i % 3 === 0), [b[0] + .1, .86, b[2] + .02], [b[0] + .22, .2, b[2] + .35], [b[0] + .28, -.9, b[2] + .75], [b[0] + .28, -1.7, b[2] + .9]].map(p => V(p)), false, 'centripetal');
    this.coil = group(mesh(new T.TubeGeometry(this.coilPath, 900, .06, 10), std('#a4532a', .35, .5)), this.cf = new Flow(this.coilPath, { gap: .8, s: .8, max: 130 })); this.cboard = mesh(rbox(7.2, 4.9, .07, .25), std('#fbfdfd', .7, 0, { transparent: true, opacity: .62, depthWrite: false }), 0, -.05, 0); this.cboard.rotation.x = -Math.PI / 2; this.cboard.castShadow = false; this.coil.add(this.cboard);
    this.add(this.bar, this.desk, this.wire, this.coil);
    // 磁力線・矢印
    this.L1 = new Lines({ color: K.B, width: 3.4, casing: 1.5, order: 8 }); this.L2 = new Lines({ color: '#93c6c0', width: 2, order: 7 }); this.H1 = new Cones(K.B, { r: .085, l: .23, max: 90 }); this.H2 = new Cones('#7dbab2', { r: .06, l: .17, max: 160 }); this.G = new Arrows(); this.ST = new Arrows(K.B, 90); this.add(this.L1, this.L2, this.H1, this.H2, this.G, this.ST);
    // 手・ねじ・大きい矢印
    this.hand = rightHand(); this.screw = group(this.sc = screw(), this.sa = turnArrow(.78, K.B)); this.sa.position.y = -.22; this.screw.position.set(-2.25, 0, 0); this.axis = new Big(K.B, .1); this.wire.add(this.screw); this.add(this.hand, this.axis);
    this.tN = lab('N極になる', K.N); this.tS = lab('S極になる', K.S); this.tA = lab('ア', K.ink, { px: 24 }); this.tI = lab('イ', K.ink, { px: 24 }); this.tCur = lab('電流', K.Id); this.tB = lab('磁界の向き', K.B); this.tNorth = lab('北', K.ink); this.tQ = lab('？', K.ink, { px: 34 }); this.add(this.tN, this.tS, this.tA, this.tI, this.tCur, this.tB, this.tNorth, this.tQ);
    this.probe = new Compass(.44, true); this.halo = mesh(new T.RingGeometry(1.12, 1.24, 48), flat('#e8590c', { transparent: true, opacity: .55 }), 0, .01, 0, false); this.halo.rotation.x = -Math.PI / 2; this.probe.add(this.halo); this.add(this.probe); this.ray = new T.Raycaster(); this.plane = new T.Plane(V(0, 1, 0), -.12);
    this.barL = P.barLines(); this.coilL = {}; this.set({});
  }
  F(p) { const { kind, s } = this.o; return kind === 'bar' ? P.bar(p, s) : kind === 'wire' ? P.wire(p, this.I) : P.coil(p, this.I); }
  // 電流が流れていないときの方位磁針は北（画面の奥）をさす。流れているときは、地球の磁界は小さいので考えない
  needle(p) { return this.o.kind !== 'bar' && Math.abs(this.I) < .08 ? [0, 0, -1] : this.F(p); }
  // 電流は流れたが、磁界はまだできていない間（順番がわかるように、電流のあとに磁界を出す）
  get pend() { return this.lag > 0 && Math.abs(this.Ic) >= .08; }
  get live() { return this.o.kind === 'bar' || Math.abs(this.I) >= .08; }
  set(o, now) {
    const k0 = this.o.kind; Object.assign(this.o, o); const q = this.o, k = q.kind; if (k !== k0) { now = true; this.lk = null; } if (now || k === 'bar') { this.I = this.Ic = q.I; this.lag = 0; this.g = 1; }
    else if (this.Ic !== q.I) { const sg = v => Math.abs(v) < .08 ? 0 : Math.sign(v); this.Ic = q.I; if (sg(q.I) === sg(this.I)) this.lag = 0; else if (!this.lag) this.lag = sg(q.I) ? CFG.field.lag : CFG.field.off; }
    this.bar.visible = this.desk.visible = k === 'bar'; this.wire.visible = k === 'wire'; this.coil.visible = k === 'coil'; this.floor.position.y = k === 'bar' ? -.2 : -1.75; this.target.set(0, k === 'wire' ? .12 : k === 'bar' ? .1 : -.05, 0); this.fit = k === 'bar' ? [3.75, 2.25] : k === 'wire' ? [3.25, 2.35] : [3.75, 2.5];
    if (now) this.magnet.rotation.y = q.s > 0 ? 0 : Math.PI; this.build(now); return this;
  }
  tilt(e, from) { this.magnet.rotation.y = from > 0 ? Math.PI * e : Math.PI * (1 - e); this.magnet.position.y = P.BAR.hy + Math.sin(e * Math.PI) * .9; }
  build(now) {
    const { kind: k, view, s, probe, stamps, mark } = this.o, live = this.live, on = live && !this.pend, I = this.I, cur = Math.abs(this.Ic) >= .08, hv = view === 'hand', sg = k === 'bar' ? s : Math.sign(I), sc = Math.sign(this.Ic) || 1;
    // 方位磁針
    const cs = view === 'comp' || view === 'both' ? (this.o.ring || RING[k]).map(([x, z]) => [x, z]) : []; if (mark && !mark.hide) cs.push([mark.x, mark.z]); for (const c of this.C.values()) c.visible = false; cs.forEach(([x, z], i) => { if (probe && Math.hypot(probe[0] - x, probe[1] - z) < .8) return; if (mark && i < cs.length - (mark.hide ? 0 : 1) && Math.hypot(mark.x - x, mark.z - z) < .7) return; let c = this.C.get(i); if (!c) { c = new Compass(); this.C.set(i, c); this.add(c); } const mv = c.position.x !== x || c.position.z !== z; c.visible = true; c.position.set(x, 0, z); c.aim(this.needle([x, 0, z]), now || mv); });
    this.tQ.visible = !!(mark && mark.hide); if (mark) this.tQ.position.set(mark.x, .15, mark.z);
    this.probe.visible = !!probe; if (probe) { this.probe.position.set(probe[0], .02, probe[1]); this.probe.aim(this.needle([probe[0], 0, probe[1]]), now); }
    this.ST.set(k === 'bar' ? stamps.map(([x, z]) => { const v = P.unit(P.bar([x, 0, z], s)); return { p: [x, .03, z], d: v, s: .5 }; }) : []);
    // 矢印（長さ＝磁界の強さのめやす）
    const g = []; if (view === 'arrow' && on) { const nx = k === 'wire' ? 4 : 5, nz = k === 'wire' ? 4 : 3, st = .66; for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) { const x = i * st, z = j * st + (k === 'wire' ? 0 : 0), r = Math.hypot(x, z); if (k === 'wire' && (r < .4 || r > Math.min(2.75, .1 + this.g * 2.8))) continue; if (k === 'bar' && Math.abs(x) < 1.75 && Math.abs(z) < .5) continue; if (k === 'coil' && Math.abs(x) < 1.95 && Math.abs(z) > .8 && Math.abs(z) < 1.2) continue; const v = this.F([x, 0, z]), b = Math.hypot(v[0], v[2]), n = k === 'bar' ? b * 1.5 : k === 'wire' ? b * .42 : b * .055; g.push({ p: [x, .03, z], d: P.unit(v), s: clamp(.2 + .5 * Math.sqrt(n), .22, .66) }); } } this.G.set(g);
    // 磁力線
    const show = (view === 'lines' || view === 'both' || hv && k === 'wire') && on; let m = [], sub = []; if (show) { if (k === 'bar') { m = flat3(this.barL, .03); sub = this.spin(this.barL, [45, 90, 135]); } else if (k === 'coil') { const N = clamp(Math.ceil(Math.abs(I) - .02), 1, 3); if (N !== this.cN && !now && this.g === 1) this.g = .25; this.cN = N; let L = this.coilL[N] || (this.coilL[N] = P.coilLines(N)); if (this.g < 1) L = L.map(l => { const c = l.length >> 1, h = Math.ceil(this.g * c); return l.slice(Math.max(0, c - h), c + h + 1); }).filter(l => l.length > 4); m = flat3(L, 0); sub = this.spin(L, [45, 90, 135]); } else { const c = (r, y) => Array.from({ length: 73 }, (_, i) => [r * Math.cos(i * Math.PI / 36), y, r * Math.sin(i * Math.PI / 36)]); /* 同心円は1つの平面だけにかく。できるときは導線から外へ広がる */ const R = [...new Set(P.wireRadii(I).map(r => Math.min(r, .12 + this.g * 2.7)))]; m = R.map(r => c(r, .03)); } }
    const key = [k, show, !!this.o.flat, k === 'bar' ? s : k === 'coil' ? Math.sign(I) + ':' + Math.ceil(Math.abs(I) - .02) : I.toFixed(2), this.g.toFixed(3)].join(); if (key !== this.lk) { this.lk = key; this.L1.set(m); if (this.o.flat) sub = []; this.L2.set(sub); const dirs = (L, q) => { const o = []; for (const l of L) { let len = 0; const ac = [0]; for (let i = 1; i < l.length; i++) ac.push(len += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1], l[i][2] - l[i - 1][2])); const fr = k === 'wire' ? (len < 5 ? [.125, .625] : [.125, .375, .625, .875]) : len < 1.1 ? [.5] : len < 4.5 ? [.5] : [.18, .5, .82]; for (const f of fr) { let i = ac.findIndex(a => a >= len * f); i = clamp(i, 1, l.length - 2); const mid = l[i]; const d = V(l[i + 1]).sub(V(l[i - 1])).normalize(); /* 向きは必ず計算した磁界に合わせる */ const F = V(this.F(mid)); if (F.dot(d) < 0) d.negate(); o.push({ p: mid, d }); } } return o; }; this.H1.set(dirs(m)); this.H2.set(dirs(sub)); }
    // 右手・右ねじ・N/S
    const c = k === 'coil', w = k === 'wire'; this.hand.visible = c && hv && cur; if (this.hand.visible) this.hand.rotation.set(0, sc > 0 ? 0 : Math.PI, 0); this.cboard.visible = !hv; this.axis.visible = c && hv && on; if (this.axis.visible) this.axis.put([-2.35 * sg, 0, 0], [sg, 0, 0], 4.9);
    this.screw.visible = w && hv && cur; this.sa.visible = on; if (w) { this.screw.rotation.x = sc < 0 ? Math.PI : 0; this.screw.position.y = sc < 0 ? 1.45 : .75; }
    const nt = !!this.o.tags; this.tN.visible = this.tS.visible = c && on && nt && view !== 'comp'; if (c) { this.tN.position.set(2.45 * sg, .98, 0); this.tS.position.set(-2.45 * sg, .98, 0); } this.tA.visible = this.tI.visible = c && !!this.o.ends; this.tA.position.set(-2.15, 1.72, 0); this.tI.position.set(2.15, 1.72, 0);
    this.tCur.visible = !c && w && cur && !this.o.noCur; this.tCur.position.set(.0, 2.3, 0); this.tCur.say(this.o.amp ? `電流 ${Math.abs(this.o.I)} A` : '電流'); this.tCur.dx = this.o.amp ? 66 : 46; this.tB.visible = hv && on && w; if (w) this.tB.position.set(1.6, .1, .9); else if (c) this.tB.position.set(3 * sg, .35, 0); this.tNorth.visible = !live && !this.pend && (view === 'comp' || view === 'both') && k !== 'bar'; this.tNorth.position.set(0, .1, w ? -2.45 : -2.3);
    this.wf.run(w ? this.Ic : 0); this.cf.run(c ? this.Ic : 0);
  }
  spin(L, A) { const o = []; for (const d of A) { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180); for (const l of L) o.push(l.map(([x, z]) => [x, z * s, z * c])); } return this.o.kind === 'bar' ? o.map(l => l.map(([x, y, z]) => [x, y + P.BAR.hy, z])).flatMap(l => { const r = []; let c = []; for (const p of l) if (p[1] > .02) c.push(p); else { if (c.length > 3) r.push(c); c = []; } if (c.length > 3) r.push(c); return r; }) : o; }
  update(dt) {
    let a = false; const d = this.Ic - this.I;
    if (this.lag > 0) { this.lag -= dt; a = true; if (this.lag <= 0) { this.lag = 0; this.I = this.Ic; this.g = 0; this.build(); this.onField && this.onField(); } }
    else if (Math.abs(d) > .001) { this.I = Math.abs(d) < .02 ? this.Ic : this.I + d * Math.min(1, dt * CFG.field.ease); this.build(); a = true; }
    if (this.g < 1 && !this.lag) { this.g = Math.min(1, this.g + dt / CFG.field.grow); this.build(); a = true; }
    for (const c of this.C.values()) if (c.visible && c.update(dt)) a = true; if (this.probe.visible && this.probe.update(dt)) a = true; if (this.wire.visible && this.wf.update(dt)) a = true; if (this.coil.visible && this.cf.update(dt)) a = true;
    if (this.screw.visible) { this.time += dt; const u = (this.time % 3) / 3; this.sc.rotation.y = this.time * 3.2; this.sc.position.y = -.55 + u * .9; this.sa.position.y = -.77 + u * .9; a = true; } return a;
  }
  // 方位磁針を指で動かす
  pick(x, y) { if (!this.o.probe) return false; const q = this.px(this.probe.position); this.gx = [q[0] - x, q[1] - y]; return Math.hypot(...this.gx) < Math.max(46, this.w * .055); }
  pull(x, y) { this.ray.setFromCamera(new T.Vector2((x + this.gx[0]) / this.w * 2 - 1, 1 - (y + this.gx[1]) / this.h * 2), this.cam); const h = this.ray.ray.intersectPlane(this.plane, V(0, 0, 0)); if (h) this.move(h.x, h.z); }
  move(x, z) {
    const k = this.o.kind; if (k === 'wire') { const r = Math.hypot(x, z), m = clamp(r, .62, 2.4); x *= m / (r || 1); z *= m / (r || 1); if (r < .01) x = m; } else { x = clamp(x, -3.15, 3.15); z = clamp(z, -1.95, 1.95); if (k === 'bar') { const ax = P.BAR.hx + .5, az = P.BAR.hz + .5; if (Math.abs(x) < ax && Math.abs(z) < az) { if ((az - Math.abs(z)) * 1.2 < ax - Math.abs(x)) z = az * (z < 0 ? -1 : 1); else x = ax * (x < 0 ? -1 : 1); } } else if (Math.abs(x) < 2.15 && Math.abs(z) > .5 && Math.abs(z) < 1.52) z = (Math.abs(z) < 1 ? .5 : 1.52) * Math.sign(z); }
    this.o.probe = [x, z]; this.probe.position.set(x, .02, z); this.probe.aim(this.needle([x, 0, z])); this.onProbe && this.onProbe(x, z);
  }
}
