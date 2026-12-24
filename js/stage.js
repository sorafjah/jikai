import { T, clamp, easeIO } from './gl.js?v=20261224a'; import { CFG } from './cfg.js?v=20261224a';
export class Stage {
  constructor(el) {
    this.el = el; const r = this.r = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); el.prepend(r.domElement); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor('#dfe8ec');
    this.main = null; this.tw = []; this.dirty = 3; this.paused = false; this.frames = 0; this.w = this.h = 0; this.onTick = null; new ResizeObserver(() => this.resize()).observe(el); this.input();
  }
  resize() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.dpr = Math.min(CFG.dprMax, window.devicePixelRatio || 1); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h); this.touch(); this.draw(); }
  touch() { this.dirty = 2; }
  tween(ms, fn, ez = easeIO) { return new Promise(res => { this.tw.push({ t: 0, ms, fn, ez, res }); this.touch(); }); }
  wait(ms) { return this.tween(ms, () => { }); }
  kill() { this.tw = []; }
  tick(dt) { this.frames++; if (this.paused) return; if (this.tw.length) { for (const w of this.tw.slice()) { if (!this.tw.includes(w)) continue; w.t += dt * 1000; const x = Math.min(1, w.t / w.ms); w.fn(w.ez(x), x); if (x >= 1) { this.tw = this.tw.filter(o => o !== w); w.res(); } } this.touch(); } if (this.onTick && this.onTick(dt)) this.touch(); if (this.main && this.main.update(dt)) this.touch(); }
  draw() { if (!this.w || !this.main) return; this.main.prepare(this.w, this.h, this.dpr, false); this.r.render(this.main.scene, this.main.cam); }
  loop() { let last = performance.now(); const f = now => { requestAnimationFrame(f); if (this.manual) return; const dt = Math.min(CFG.maxDt, (now - last) / 1000); last = now; this.tick(dt); if (this.dirty > 0) { this.dirty--; this.draw(); } }; requestAnimationFrame(f); }
  input() {
    const c = this.r.domElement, P = new Map(); let grab = false, two = null, moved = 0; const at = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.addEventListener('pointerdown', e => { if (!this.main) return; c.setPointerCapture(e.pointerId); const p = at(e); P.set(e.pointerId, p); moved = 0; if (P.size === 1) { this.main.prepare(this.w, this.h, this.dpr, false); grab = !this.lock && !!this.main.pick && this.main.pick(...p); if (grab) this.onGrab && this.onGrab(); } else grab = false; two = null; e.preventDefault(); });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const q = at(e); P.set(e.pointerId, q); const dx = q[0] - p[0], dy = q[1] - p[1]; moved += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { if (grab) this.main.pull(...q); else if (!this.fixed) { this.main.drag(dx, dy); this.onDrag && this.onDrag(); } } else { const v = [...P.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); if (two && !this.fixed) { this.main.pinch(d / two); this.onDrag && this.onDrag(); } two = d; } this.touch(); });
    const up = e => { if (P.size === 1 && moved < 9 && P.has(e.pointerId) && this.onTap && e.type === 'pointerup') this.onTap(...at(e)); P.delete(e.pointerId); two = null; if (grab && this.main.drop) this.main.drop(); grab = false; this.touch(); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); if (this.main && !this.fixed) { this.main.pinch(Math.exp(-e.deltaY * .001)); this.onDrag && this.onDrag(); this.touch(); } }, { passive: false });
  }
  // カードや説明の絵：本物の3Dをその場で撮る
  snap(world, w, h, fn, type = 'image/jpeg') { fn && fn(world); const r = this.r; r.setPixelRatio(1); r.setSize(w, h, false); world.prepare(w, h, 1, false); r.render(world.scene, world.cam); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.domElement, 0, 0); if (this.w) { r.setPixelRatio(this.dpr); r.setSize(this.w, this.h); } this.touch(); return c.toDataURL(type, .88); }
}
export { clamp };
