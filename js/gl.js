// three.js の下ごしらえ：太い線、文字、印、カメラの共通部品
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';
import { rb } from './text.js?v=20261223a';
export { T };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const V = (x, y, z) => Array.isArray(x) ? new T.Vector3(...x) : new T.Vector3(x, y, z);

// ───────── 太さのある線（白いふち付き）。dash を入れると破線 ─────────
const LVS = `attribute vec3 iA,iB,iL; uniform vec2 uRes; uniform float uW,uCase; varying float vX,vLen,vY,vS;
void main(){ vec4 a=projectionMatrix*modelViewMatrix*vec4(iA,1.),b=projectionMatrix*modelViewMatrix*vec4(iB,1.);
  if(a.w<.02&&b.w<.02){ gl_Position=vec4(2.,2.,2.,1.); return; } if(a.w<.02) a=mix(b,a,(b.w-.02)/(b.w-a.w)); if(b.w<.02) b=mix(a,b,(a.w-.02)/(a.w-b.w));
  vec2 sa=a.xy/a.w*uRes*.5,sb=b.xy/b.w*uRes*.5,d=sb-sa; float l=length(d); d=l>1e-4?d/l:vec2(1.,0.); vec2 n=vec2(-d.y,d.x); float w=uW*.5+uCase+1.;
  vec4 c=position.x<.5?a:b; vX=position.x<.5?-w:l+w; vLen=l; vY=position.y*w; vS=mix(iL.x,iL.y,clamp(vX/max(l,1e-3),0.,1.));
  vec2 s=(position.x<.5?sa:sb)+d*(position.x<.5?-w:w)+n*position.y*w; gl_Position=vec4(s/(uRes*.5)*c.w,c.z,c.w); }`;
const LFS = `uniform vec3 uCol,uCaseCol; uniform float uW,uCase,uOp,uDash; varying float vX,vLen,vY,vS;
void main(){ float x=vX<0.?-vX:max(0.,vX-vLen),q=length(vec2(x,vY)),r=uW*.5; float a=1.-smoothstep(r+uCase-.7,r+uCase+.7,q); if(uDash>0.&&fract(vS*uDash)>.56) discard;
  a*=uOp; if(a<.02) discard; gl_FragColor=vec4(mix(uCol,uCaseCol,uCase>0.?smoothstep(r-.6,r+.6,q):0.),a);
  #include <colorspace_fragment>
}`;
export class Lines extends T.Mesh {
  constructor({ color = '#17203f', width = 3, dash = 0, order = 6, casing = 0, caseColor = '#ffffff', depth = true, opacity = 1 } = {}) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    super(g, new T.ShaderMaterial({ vertexShader: LVS, fragmentShader: LFS, transparent: true, depthWrite: false, depthTest: depth, side: T.DoubleSide, uniforms: { uCol: { value: new T.Color(color) }, uCaseCol: { value: new T.Color(caseColor) }, uCase: { value: 0 }, uW: { value: width }, uOp: { value: opacity }, uDash: { value: dash }, uRes: { value: new T.Vector2(1, 1) } } }));
    this.w = width; if (casing) { this.under = new Lines({ color: caseColor, width: width + casing * 2, dash, order: order - .5, depth, opacity }); this.add(this.under); } this.cap = 0; this.frustumCulled = false; this.renderOrder = order; g.instanceCount = 0; this.visible = false;
  }
  fitTo(w, h, dpr, k) { const u = this.material.uniforms; u.uRes.value.set(w * dpr, h * dpr); u.uW.value = this.w * k * dpr; }
  // list: 折れ線の配列 [[ [x,y,z],… ],…]
  set(list) {
    if (this.under) this.under.set(list);
    const N = list.reduce((s, p) => s + Math.max(0, p.length - 1), 0), g = this.geometry;
    if (N > this.cap) { this.cap = Math.ceil(N * 1.4) + 16; g.dispose(); for (const k of ['iA', 'iB', 'iL']) g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(this.cap * 3), 3).setUsage(T.DynamicDrawUsage)); }
    let i = 0; const at = g.attributes; for (const p of list) { let acc = 0; for (let j = 0; j + 1 < p.length; j++, i++) { const a = p[j], b = p[j + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); at.iA.setXYZ(i, ...a); at.iB.setXYZ(i, ...b); at.iL.setXYZ(i, acc, acc += l, 0); } }
    if (N) for (const k of ['iA', 'iB', 'iL']) at[k].needsUpdate = true; g.instanceCount = N; this.visible = N > 0; return this;
  }
  set color(c) { this.material.uniforms.uCol.value.set(c); } set opacity(v) { if (this.under) this.under.opacity = v; this.material.uniforms.uOp.value = v; this.visible = v > .02 && this.geometry.instanceCount > 0; }
}

export function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

// ───────── 3Dの中の文字。{漢字|かんじ} でふりがな。大きさは画面の px で決める ─────────
export const FONT = '"BIZ UDPGothic","BIZ UDGothic","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif';
const ALL = new Set(); export const rubyState = { on: true };
export function setRuby(v) { rubyState.on = v; ALL.forEach(l => l.paint()); }
const parse = s0 => { const s = rb(s0), o = []; s.replace(/\{([^|{}]+)\|([^{}]+)\}|([^{}]+)/g, (m, a, b, c) => { o.push(a ? [a, b] : [c, '']); return ''; }); return o; };
export function paintText(g, s, x, y, px, { color = '#17203f', ruby = rubyState.on, stroke = null, sw = 0, measure = false } = {}) {
  const P = parse(s); let W = 0; const m = P.map(([a, b]) => { g.font = `700 ${px}px ${FONT}`; const wa = g.measureText(a).width; let wb = 0; if (b && ruby) { g.font = `700 ${px * .48}px ${FONT}`; wb = g.measureText(b).width; } const w = Math.max(wa, wb); W += w; return [a, b, w]; });
  if (measure) return W; let X = x - W / 2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const pass of stroke ? [1, 0] : [0]) { X = x - W / 2; for (const [a, b, w] of m) { const d = (t, f, yy) => { g.font = `700 ${f}px ${FONT}`; if (pass) { g.strokeStyle = stroke; g.lineWidth = sw; g.strokeText(t, X + w / 2, yy); } else { g.fillStyle = color; g.fillText(t, X + w / 2, yy); } }; d(a, px, y); if (b && ruby) d(b, px * .48, y - px * .74); X += w; } } return W;
}
export class Label extends T.Sprite {
  constructor(text, { px = 20, color = '#17203f', bg = null, border = null, stroke = null, order = 40, depth = false, dy = 0, dx = 0, pad = 8, mo = false } = {}) {
    super(new T.SpriteMaterial({ transparent: true, depthTest: depth, depthWrite: false, sizeAttenuation: false })); Object.assign(this, { text, o: { px, color, bg, border, stroke, pad }, dy, dx, mo }); this.renderOrder = order; ALL.add(this); this.paint();
  }
  say(t, o) { if (t === this.text && (!o || Object.keys(o).every(k => o[k] === this.o[k]))) return; this.text = t; if (o) Object.assign(this.o, o); this.paint(); }
  paint() {
    const { px, color, bg, border, stroke, pad } = this.o, k = 2, c = this.cv || (this.cv = document.createElement('canvas')), g = c.getContext('2d'), rv = rubyState.on && /\|/.test(rb(this.text)), W = paintText(g, this.text, 0, 0, px * k, { measure: true }), pd = (bg ? pad : 4) * k, top = rv ? px * k * .5 : 0;
    c.width = Math.ceil(W + pd * 2); c.height = Math.ceil(px * k * 1.24 + top + (bg ? 6 * k : 4 * k)); if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(1, 1, c.width - 2, c.height - 2, Math.min(c.height / 2, 10 * k)); g.fill(); if (border) { g.strokeStyle = border; g.lineWidth = 2 * k; g.stroke(); } }
    paintText(g, this.text, c.width / 2, c.height / 2 + top / 2 + px * .06, px * k, { color, stroke, sw: 4.5 * k }); if (this.material.map) this.material.map.dispose(); const t = this.material.map = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; this.material.needsUpdate = true; this.pw = c.width / k; this.ph = c.height / k;
  }
  fitTo(w, h, fov, k) { const s = 2 * Math.tan(fov * Math.PI / 360) / h * k; this.scale.set(this.pw * s, this.ph * s, 1); this.center.set(.5 - this.dx / this.pw, .5 - this.dy / this.ph); }
}
// 画面いっぱいの背景（上の色 → 下の色）
export function backdrop(a, b) {
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: new T.Color(a) }, b: { value: new T.Color(b) } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: 'uniform vec3 a,b; varying vec2 v; void main(){ gl_FragColor=vec4(mix(b,a,smoothstep(-1.,1.,v.y)),1.);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = -100; return m;
}
// ───────── 1つの「世界」＝場面とカメラ ─────────
export class World {
  constructor(fov) { this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(fov, 1, .05, 200); this.dive = 0; this.w = this.h = 1; }
  add(...o) { this.scene.add(...o); return o[0]; }
  // pad：スマホで右上の小窓にかくれる幅。その分だけ、図を左に寄せる
  // 画面の大きさに合わせて、線の太さ・文字の大きさ・カメラを決める
  prepare(w, h, dpr, inset, pad = 0) { const u = w - pad; this.w = w; this.h = h; this.inset = inset; this.cam.aspect = u / h; this.place(u, h, inset); if (pad) this.cam.setViewOffset(u, h, 0, 0, w, h); else { this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); } this.cam.updateMatrixWorld(); const k = this.k = inset ? clamp(w / 330, .5, .8) : clamp(Math.min(u, h * 1.3) / 640, w < 420 ? .54 : .66, 1.12), f = this.cam.fov; this.scene.traverse(o => { if (o instanceof Lines) o.fitTo(w, h, dpr, k); else if (o.fitTo) { if (o.mo) o.visible = !inset; o.fitTo(w, h, f, k); } }); }
  update() { return false; }
  px(p) { const v = (p.isVector3 ? p.clone() : V(p)).project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; }
}
// 外からながめるカメラ（なぞると回る）
export class OrbitWorld extends World {
  constructor() { super(28); this.yaw = .6; this.pitch = .4; this.zoom = 1; this.fit = [2, 2]; this.target = V(0, 0, 0); this.pMin = .06; this.pMax = 1.5; this.eye = V(0, 0, 0); }
  place(w, h) { const t = Math.tan(this.cam.fov * Math.PI / 360), D = Math.max(this.fit[1] / t, this.fit[0] / (t * w / h)) / this.zoom, cp = Math.cos(this.pitch); this.dist = D; const p = V(D * cp * Math.sin(this.yaw), D * Math.sin(this.pitch), D * cp * Math.cos(this.yaw)).add(this.target); if (this.dive) { p.lerp(this.eye, this.dive * .93); } this.cam.position.copy(p); this.cam.lookAt(this.dive ? this.target.clone().lerp(this.eye, Math.min(1, this.dive * 2)) : this.target); this.cam.near = Math.max(.02, D * .02); this.cam.far = D * 8; }
  drag(dx, dy) { this.yaw -= dx * .0085; this.pitch = clamp(this.pitch + dy * .0085, this.pMin, this.pMax); }
  pinch(k) { this.zoom = clamp(this.zoom * k, .7, 2.6); }
}
