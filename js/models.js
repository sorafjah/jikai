// 磁石・方位磁針・矢印・手などの3Dの部品
import { T, V, canvasTex, FONT, OrbitWorld, backdrop } from './gl.js?v=20261223a'; import { CFG } from './cfg.js?v=20261223a'; import { BAR } from './phys.js?v=20261223a';
const K = CFG.col, UP = V(0, 1, 0), O = new T.Object3D();
let env = null; export function makeEnv(r) { const s = new T.Scene(); s.background = new T.Color('#aebcc6'); const b = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }; b('#ffffff', 5, 6, 5, 0, 8, 1); b('#ffffff', 2.4, 3, 7, -8, 3, 3); b('#dff0ff', 1.7, 3, 7, 8, 2, 2); b('#5b6a76', 1, 20, 20, 0, -7, 0); const p = new T.PMREMGenerator(r); env = p.fromScene(s, .03).texture; }
export const std = (color, rough = .55, metal = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
export const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sh; return o; };
export const group = (...a) => { const g = new T.Group(); a.length && g.add(...a); return g; };
export const flat = (c, o = {}) => new T.MeshBasicMaterial({ color: c, ...o });

// 共通の舞台：明るい背景・やわらかい影
export class Lab extends OrbitWorld {
  constructor(floor = -1.5) { super(); this.scene.environment = env; this.scene.environmentIntensity = .62; this.add(backdrop('#eef4f6', '#c9d7dd')); this.add(new T.HemisphereLight('#ffffff', '#9fb0ba', .85)); const d = this.sun = new T.DirectionalLight('#fff6e8', 2.1); d.position.set(-3.5, 9, 5); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 22 }); d.shadow.bias = -.0006; d.shadow.normalBias = .02; d.shadow.radius = 5; this.add(d); this.floor = mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: .2, color: '#17304a' }), 0, floor, 0); this.floor.rotation.x = -Math.PI / 2; this.floor.castShadow = false; this.add(this.floor); this.yMax = 9; this.home0 = { yaw: .5, pitch: .4 }; }
  view(yaw, pitch, zoom = 1) { this.home0 = { yaw, pitch, zoom }; this.yaw = yaw; this.pitch = pitch; this.zoom = zoom; }
  drag(dx, dy) { super.drag(dx, dy); this.yaw = Math.min(this.yMax, Math.max(-this.yMax, this.yaw)); }
  back(st) { const a = [this.yaw, this.pitch, this.zoom], h = this.home0, y0 = this.yMax > 5 ? h.yaw + Math.round((a[0] - h.yaw) / (2 * Math.PI)) * 2 * Math.PI : h.yaw; return st.tween(500, e => { this.yaw = a[0] + (y0 - a[0]) * e; this.pitch = a[1] + (h.pitch - a[1]) * e; this.zoom = a[2] + ((h.zoom || 1) - a[2]) * e; }); }
}
export function rbox(w, h, d, r = .06) { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const v = Math.min(r, d / 4) * .6, g = new T.ExtrudeGeometry(s, { depth: d - v * 2, bevelEnabled: true, bevelThickness: v, bevelSize: v, bevelOffset: -v, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -d / 2 + v); return g; }
export const tube = (pts, r, mat, n = 0, sm = true) => mesh(new T.TubeGeometry(sm ? new T.CatmullRomCurve3(pts.map(p => V(p)), false, 'centripetal') : poly(pts), n || pts.length * 8, r, 12), mat);
export function poly(pts, rad = .12) { const c = new T.CurvePath(), P = pts.map(p => V(p)); let a = P[0]; for (let i = 1; i < P.length - 1; i++) { const u = P[i - 1].clone().sub(P[i]), w = P[i + 1].clone().sub(P[i]), q = Math.min(rad, u.length() * .45, w.length() * .45), s = P[i].clone().addScaledVector(u.normalize(), q), e = P[i].clone().addScaledVector(w.normalize(), q); c.add(new T.LineCurve3(a, s)); c.add(new T.QuadraticBezierCurve3(s, P[i], e)); a = e; } c.add(new T.LineCurve3(a, P[P.length - 1])); return c; }
const letter = (ch, col = '#fff') => canvasTex(128, 128, g => { g.font = `700 108px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(ch, 64, 70); });
const LT = {}; export function decal(ch, size, pos, n) { const m = mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: LT[ch] || (LT[ch] = letter(ch)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), ...pos, false); if (n === 'y') m.rotation.x = -Math.PI / 2; if (n === '-y') m.rotation.x = Math.PI / 2; if (n === '-z') m.rotation.y = Math.PI; if (n === 'x') m.rotation.y = Math.PI / 2; if (n === '-x') m.rotation.y = -Math.PI / 2; return m; }

// 棒磁石（左がN極）
export function barMagnet() { const g = group(), h = BAR.hx, w = BAR.hz * 2, t = BAR.hy * 2; g.add(mesh(rbox(h, t, w, .04), std(K.N, .42), -h / 2), mesh(rbox(h, t, w, .04), std(K.S, .42), h / 2)); for (const [c, x] of [['N', -h * .68], ['S', h * .68]]) { g.add(decal(c, .6, [x, t / 2 + .004, 0], 'y')); g.add(decal(c, .4, [x, 0, w / 2 + .004], 'z')); g.add(decal(c, .4, [x, 0, -w / 2 - .004], '-z')); } return g; }

// 方位磁針。赤い矢の形がN極。aim() で向きを決め、ばねでゆれて止まる
const ND = (() => { const mk = p => { const s = new T.Shape(); p.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const g = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; }; return { n: mk([[0, -.15], [.42, -.15], [.42, -.33], [.86, 0], [.42, .33], [.42, .15], [0, .15]]), s: mk([[0, -.15], [-.82, -.15], [-.66, 0], [-.82, .15], [0, .15]]) }; })();
let dial = null; const dialTex = () => dial || (dial = canvasTex(256, 256, g => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = '#5b6b7d'; g.fillRect(-2, -118, 4, i % 6 === 5 ? 22 : 11); } }));
let CM = null; export class Compass extends T.Group {
  constructor(r = .34, big = false) { super(); const M = CM || (CM = { ring: std('#d8a63c', .4, .25), ringB: std('#e8590c', .5), face: std('#ffffff', .8, 0, { map: dialTex() }), n: flat(K.N), s: flat('#8f9bab'), hub: std('#14233a', .4) }); this.r = r; const b = mesh(new T.CylinderGeometry(1, 1.04, .26, 40), big ? M.ringB : M.ring, 0, .13), f = mesh(new T.CircleGeometry(.89, 40), M.face, 0, .266, 0, false); f.receiveShadow = true; f.rotation.x = -Math.PI / 2; this.face = f; const n = this.nd = group(mesh(ND.n, M.n, 0, 0, 0, false), mesh(ND.s, M.s, 0, 0, 0, false), mesh(new T.CylinderGeometry(.09, .09, .1, 16), M.hub, 0, .06, 0, false)); n.position.y = .3; this.add(b, f, n); this.scale.setScalar(r); this.a = 0; this.w = 0; this.t = 0; }
  aim(v, now) { const t = Math.atan2(-v[2], v[0]); let d = t - this.a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(Math.abs(d) - Math.PI) < .02) d -= .04 * Math.sign(d); this.t = this.a + d; if (now) { this.a = this.t; this.w = 0; } this.nd.rotation.y = this.a; }
  update(dt) { const d = this.t - this.a; if (Math.abs(d) < .002 && Math.abs(this.w) < .01) { if (this.a !== this.t) { this.a = this.t; this.nd.rotation.y = this.a; return true; } return false; } const n = 4, h = dt / n; for (let i = 0; i < n; i++) { this.w += (CFG.needle.k * (this.t - this.a) - CFG.needle.c * this.w) * h; this.a += this.w * h; } this.nd.rotation.y = this.a; return true; }
  get dir() { return [Math.cos(this.t), 0, -Math.sin(this.t)]; }
}

// たくさんの矢じり（ふち付き）。list: [{p,d,s}]
export class Cones extends T.Group {
  constructor(col, { edge = null, max = 80, r = .09, l = .24, opacity = 1 } = {}) { super(); this.max = max; const mk = (c, k, side) => { const g = new T.ConeGeometry(r * k, l * k, 18); g.translate(0, 0, 0); const m = new T.InstancedMesh(g, flat(c, { side, transparent: opacity < 1, opacity }), max); m.frustumCulled = false; m.count = 0; this.add(m); return m; }; if (edge) this.e = mk(edge, 1.22, T.BackSide); this.m = mk(col, 1, T.FrontSide); }
  set(L) { const n = Math.min(this.max, L.length); for (let i = 0; i < n; i++) { const { p, d, s = 1 } = L[i]; O.position.set(...(p.isVector3 ? p.toArray() : p)); O.quaternion.setFromUnitVectors(UP, d.isVector3 ? d : V(d)); O.scale.setScalar(s); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); if (this.e) this.e.setMatrixAt(i, O.matrix); } for (const m of [this.m, this.e]) if (m) { m.count = n; m.instanceMatrix.needsUpdate = true; } this.visible = n > 0; return this; }
}
// 平らな矢印の集まり（磁界の向きと強さ）
export class Arrows extends T.Group {
  constructor(col = K.B, max = 160) { super(); const s = new T.Shape([[-.5, -.055], [.12, -.055], [.12, -.19], [.5, 0], [.12, .19], [.12, .055], [-.5, .055]].map(a => new T.Vector2(...a))), g = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); g.rotateX(-Math.PI / 2); this.m = new T.InstancedMesh(g, flat(col), max); this.m.frustumCulled = false; this.m.count = 0; this.max = max; this.add(this.m); }
  set(L) { const n = Math.min(this.max, L.length); for (let i = 0; i < n; i++) { const { p, d, s = 1 } = L[i]; O.position.set(...p); O.rotation.set(0, Math.atan2(-d[2], d[0]), 0); O.scale.set(s, 1, .55 + .45 * s); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); } this.m.count = n; this.m.instanceMatrix.needsUpdate = true; this.visible = n > 0; return this; }
}
// 電流：導線の上を動いていく矢じり
export class Flow extends Cones {
  constructor(curve, { gap = .42, s = 1, max = 120 } = {}) { super(K.I, { edge: K.Id, max, r: .115, l: .28 }); this.gap = gap; this.s = s; this.off = 0; this.v = 0; this.path(curve); }
  path(c) { this.len = c.getLength(); const N = Math.max(40, Math.ceil(this.len * 14)); this.pt = c.getSpacedPoints(N); this.N = N; this.lay(); }
  at(u) { const q = Math.min(.99999, Math.max(0, u / this.len)) * this.N, i = Math.floor(q), a = this.pt[i], b = this.pt[i + 1]; return { p: a.clone().lerp(b, q - i), d: b.clone().sub(a).normalize() }; }
  lay() { if (!this.v) { this.set([]); return; } const L = [], sg = Math.sign(this.v), n = Math.max(1, Math.round(this.len / this.gap)), g = this.len / n; for (let i = 0; i < n; i++) { const u = (((i + this.off) % n) + n) % n * g, { p, d } = this.at(u), e = Math.min(1, u / .12, (this.len - u) / .12); if (e < .3) continue; L.push({ p, d: d.multiplyScalar(sg), s: this.s * e }); } this.set(L); }
  // v：電流（符号が向き）
  run(v) { if (Math.sign(v) !== Math.sign(this.v) || !v !== !this.v) { this.v = v; this.lay(); } this.v = v; } update(dt) { if (!this.v) return false; this.off += Math.sign(this.v) * (.35 + .75 * Math.abs(this.v)) * dt / this.gap * .55; this.lay(); return true; }
}
// 太い矢印（力・磁界）
export class Big extends T.Group {
  constructor(col, r = .1) { super(); const m = flat(col), w = flat('#ffffff', { side: T.BackSide }), c = new T.CylinderGeometry(r, r, 1, 20), h = new T.ConeGeometry(r * 2.3, r * 4.2, 24); this.r = r; this.p = [c, h].flatMap(g => [new T.Mesh(g, m), new T.Mesh(g, w)]); this.add(...this.p); this.len(1); }
  len(L) { const h = Math.min(this.r * 4.2, L * .6), b = Math.max(.01, L - h), k = 1 + .045 / this.r; this.visible = L > .05; [[0, 1], [1, k]].forEach(([i, q]) => { this.p[i].scale.set(q, b + (i ? .045 : 0), q); this.p[i].position.y = b / 2; const f = h / (this.r * 4.2); this.p[2 + i].scale.set(i ? 1 + .06 / (this.r * 2.3) : 1, f * (i ? 1 + .13 / (this.r * 4.2) : 1), i ? 1 + .06 / (this.r * 2.3) : 1); this.p[2 + i].position.y = b + h / 2 + (i ? .012 : 0); }); return this; }
  put(p, d, L) { this.position.set(...p); this.quaternion.setFromUnitVectors(UP, V(d).normalize()); return this.len(L); }
}

// ───────── 手 ─────────
const SK = '#f0b98d', NAIL = '#fbe3d6', CUFF = '#3d5a80';
function finger(P, r0, r1, nail) { const c = new T.CatmullRomCurve3(P.map(p => V(p)), false, 'centripetal'), n = 26, g = new T.TubeGeometry(c, n, 1, 14), a = g.attributes.position, m = std(SK, .62); for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= 14; j++) { const k = i * 15 + j; a.setXYZ(k, q.x + (a.getX(k) - q.x) * r, q.y + (a.getY(k) - q.y) * r, q.z + (a.getZ(k) - q.z) * r); } } g.computeVertexNormals(); const o = group(mesh(g, m), mesh(new T.SphereGeometry(r0, 16, 12), m, ...P[0]), mesh(new T.SphereGeometry(r1, 16, 12), m, ...P[P.length - 1])); if (nail) { const e = c.getPointAt(.95), t = c.getTangentAt(.97), u = V(nail).addScaledVector(t, -V(nail).dot(t)).normalize(), k = mesh(new T.SphereGeometry(1, 14, 10), std(NAIL, .35)); k.scale.set(r1 * .72, r1 * .32, r1 * .95); k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u.clone().cross(t), u, t)); k.position.copy(e).addScaledVector(u, r1 * .84); o.add(k); } return o; }
// 左手（フレミング）。手の中の座標：x＝中指（電流）、y＝人さし指（磁界）、z＝親指（力）。x = y × z なので左手になる
export function leftHand() {
  const g = group(), m = std(SK, .62), ball = (x, y, z, a, b, c) => { const o = mesh(new T.SphereGeometry(1, 26, 18), m, x, y, z); o.scale.set(a, b, c); g.add(o); }; g.add(mesh(new T.CapsuleGeometry(.17, .72, 8, 20), m, 0, -.5, -.05), mesh(new T.CapsuleGeometry(.18, .78, 8, 20), m, 0, -.5, -.27), mesh(new T.CapsuleGeometry(.175, .74, 8, 20), m, 0, -.52, -.52), mesh(new T.CapsuleGeometry(.16, .62, 8, 20), m, 0, -.58, -.74)); ball(.05, -.72, -.1, .2, .36, .2); ball(.03, -.7, -.6, .18, .38, .2); ball(0, -.55, -.39, .175, .5, .42);
  g.add(finger([[0, -.2, 0], [0, .3, 0], [0, 1.15, 0]], .15, .115, [-1, 0, 0]), finger([[0, -.2, -.27], [.01, .2, -.27], [.13, .37, -.27], [.5, .4, -.27], [1.2, .39, -.27]], .155, .115, [0, 1, 0]), finger([[0, -.2, -.53], [.02, .16, -.53], [.2, .32, -.53], [.42, .2, -.53], [.42, -.1, -.53], [.28, -.24, -.53]], .145, .115), finger([[0, -.2, -.77], [.02, .1, -.77], [.18, .24, -.77], [.38, .13, -.77], [.38, -.12, -.77], [.26, -.24, -.77]], .13, .1), finger([[.1, -.85, -.35], [.14, -.62, .02], [.12, -.5, .32], [.1, -.47, 1.0]], .19, .125, [0, -1, 0]));
  const w = mesh(new T.CylinderGeometry(.33, .27, .55, 24), m, 0, -1.2, -.36), c = mesh(new T.CylinderGeometry(.42, .4, .55, 28), std(CUFF, .8), 0, -1.62, -.36); w.scale.x = c.scale.x = .72; g.add(w, c); return g;
}
export const aimLeft = (g, I, B) => { const x = V(I).normalize(), y = V(B).normalize(), z = x.clone().cross(y); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); return z; };
// 右手（にぎる形）。x＝親指。4本の指は x軸の右ねじの向き（y→z）に曲がるので右手になる
export function rightHand(R = 1.12) {
  const g = group(), D = Math.PI / 180, P = (x, a, r) => [x, r * Math.cos(a * D), r * Math.sin(a * D)], arc = (x, a0, a1, r0, r1) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return P(x, a0 + (a1 - a0) * t, r0 + (r1 - r0) * t); }), m = std(SK, .62), X = [.5, .15, -.2, -.53], E = [118, 132, 126, 108];
  X.forEach((x, i) => g.add(finger(arc(x, -30, E[i], R + .2, R + .13), .185, i === 3 ? .125 : .14, P(0, E[i], 1))));
  // 手の甲：4本の指のつけ根から手首まで、丸いふくらみを重ねる
  X.forEach((x, i) => { const q = arc(x, -82, -24, R + .2, R + .2), k = finger(q, .205, .195); g.add(k); }); const pad = (x, a, a2, b, c) => { const o = mesh(new T.SphereGeometry(1, 30, 20), m, ...P(x, a, R + .2)); const n = V(P(0, a, 1)), t = V(P(0, a + 90, 1)); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(1, 0, 0), n, V(1, 0, 0).cross(n))); o.scale.set(a2, b, c); g.add(o); }; pad(-.02, -50, .6, .215, .5); pad(-.02, -70, .58, .23, .42); pad(.36, -70, .28, .25, .42);
  g.add(finger([P(.35, -74, R + .22), P(.75, -58, R + .24), P(1.1, -46, R + .24), P(1.95, -38, R + .22)], .235, .15, P(0, -40, 1)));
  const at = P(0, -84, R + .2), w = mesh(new T.CylinderGeometry(.36, .4, .8, 26), m), c = mesh(new T.CylinderGeometry(.56, .6, .8, 30), std(CUFF, .8)), dr = V(P(0, -174, 1)); for (const [o, d] of [[w, .42], [c, 1.05]]) { o.position.copy(V(at)).addScaledVector(dr, d); o.quaternion.setFromUnitVectors(UP, dr); o.scale.z = 1.25; o.scale.x = .8; g.add(o); }
  // 円柱の断面は、手のはば(x)に合わせて広くする
  for (const o of [w, c]) { o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(1, 0, 0), dr, V(1, 0, 0).cross(dr))); o.scale.set(1.3, 1, .72); } return g;
}
// 右ねじ（頭が -y 側、先が +y 側）。回る向きは rot.y が増える向き＝+y へ進む右ねじ
export function screw() { const g = group(), m = std('#8d99a6', .28, .9), R = .2, L = 1.35, P = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 2 * 7.5; P.push([R * 1.05 * Math.sin(a), -.1 + (L - .1) * i / 160, R * 1.05 * Math.cos(a)]); } const core = mesh(new T.CylinderGeometry(R * .9, R * .9, L, 24), m, 0, L / 2 - .12), tip = mesh(new T.ConeGeometry(R * .9, .3, 24), m, 0, L + .02), head = mesh(new T.CylinderGeometry(.42, .42, .22, 32), m, 0, -.22); const sl = std('#2d3742', .6); g.add(core, tip, head, tube(P, .055, m, 420), mesh(new T.BoxGeometry(.62, .04, .1), sl, 0, -.33), mesh(new T.BoxGeometry(.1, .04, .62), sl, 0, -.33)); const mk = mesh(new T.BoxGeometry(.13, .23, .06), std('#e8590c', .5), 0, -.22, .42); g.add(mk); return g; }
// まわる向きを示す曲がった矢印（+y まわりの右ねじの向き）
export function turnArrow(R, col, a0 = 0, a1 = 280, th = .055) { const D = Math.PI / 180, p = a => [R * Math.sin(a * D), 0, R * Math.cos(a * D)], P = []; for (let a = a0; a <= a1; a += 8) P.push(p(a)); const e = p(a1 + 6), q = p(a1 + 8), g = group(tube(P, th, flat(col), 90)), c = mesh(new T.ConeGeometry(th * 3.1, th * 6, 20), flat(col), ...e, false); c.quaternion.setFromUnitVectors(UP, V(q).sub(V(e)).normalize()); g.add(c); g.children.forEach(o => o.castShadow = false); return g; }
