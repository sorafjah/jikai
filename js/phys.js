// 理科の計算だけ（画面のことは知らない）。向きの決まりはすべてここで1回だけ決める
// 座標：x＝右、y＝上、z＝手前
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); };

// ───── 棒磁石（x軸の上に置く。s=1 なら左がN極）。磁極を2つの点で表す ─────
export const BAR = { pole: 1.3, hx: 1.6, hz: .36, hy: .24 };
export function bar(p, s = 1) { const f = (x0, q) => { const d = [p[0] - x0, p[1], p[2]], r = Math.max(.05, len(d)); return d.map(v => q * v / r ** 3); }, n = f(-BAR.pole * s, 1), t = f(BAR.pole * s, -1); return n.map((v, i) => v + t[i]); }

// ───── 直線電流（y軸の上。I>0 なら上向き）。B = I × r / r² ─────
export function wire(p, I = 1) { const r2 = Math.max(.01, p[0] ** 2 + p[2] ** 2); return cross([0, I, 0], [p[0], 0, p[2]]).map(v => v / r2); }

// ───── コイル（x軸まわり。I>0 なら x の正の向きに進む右ねじの向きに電流が回る）─────
export const COIL = { R: 1, n: 8, L: 3.2 };
const KE = m => { let a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), s = c * c / 2, q = 1; for (let i = 0; i < 9; i++) { const an = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = an; q *= 2; s += q * c * c / 2; } const K = Math.PI / (2 * a); return [K, K * (1 - s)]; };
export function loop(x, r, R = 1) { r = Math.max(1e-4, Math.abs(r)); const al = Math.max(1e-4, R * R + r * r + x * x - 2 * R * r), be = Math.sqrt(R * R + r * r + x * x + 2 * R * r), [K, E] = KE(Math.min(.999999, 1 - al / (be * be))), c = 1 / (2 * al * be); return [c * ((R * R - r * r - x * x) * E + al * K), c * x / r * ((R * R + r * r + x * x) * E - al * K)]; }
export function coil(p, I = 1) { const r = Math.hypot(p[1], p[2]), { n, L, R } = COIL; let a = 0, b = 0; for (let i = 0; i < n; i++) { const q = loop(p[0] - (i / (n - 1) - .5) * L, r, R); a += q[0]; b += q[1]; } a *= I; b *= I; return r < 1e-6 ? [a, 0, 0] : [a, b * p[1] / r, b * p[2] / r]; }
// コイルの線の形（t=0→1 が I>0 の向き）
export const helix = t => { const a = 2 * Math.PI * COIL.n * t; return [(t - .5) * COIL.L * COIL.n / (COIL.n - 1), COIL.R * Math.cos(a), COIL.R * Math.sin(a)]; };

// ───── 磁力線をたどる（xz平面。p2=[x,z]）─────
export function trace(F, p, { step = .04, max = 1100, stop, dir = 1 } = {}) { const o = [p.slice()]; let q = p.slice(); const f = a => { const v = F([a[0], 0, a[1]]), l = Math.hypot(v[0], v[2]) || 1; return [dir * v[0] / l, dir * v[2] / l]; }; for (let i = 0; i < max; i++) { const k1 = f(q), k2 = f([q[0] + step / 2 * k1[0], q[1] + step / 2 * k1[1]]), k3 = f([q[0] + step / 2 * k2[0], q[1] + step / 2 * k2[1]]), k4 = f([q[0] + step * k3[0], q[1] + step * k3[1]]); const n = [0, 1].map(j => q[j] + step / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j])); if (stop && stop(n, q)) { o.push(n); break; } q = n; o.push(q); } return o; }
const BX = 7.5, BZ = 5.6, out = q => Math.abs(q[0]) > BX || Math.abs(q[1]) > BZ;
const inBar = q => Math.abs(q[0]) < BAR.hx && Math.abs(q[1]) < BAR.hz;
// 棒磁石の磁力線：左のN極（s=1）から出て、右のS極に入る。磁石の外側だけ
export function barLines() {
  const L = []; for (const d of [0, 24, 48, 72, 98, 126, 153, -24, -48, -72, -98, -126, -153]) { const a = Math.PI - d * Math.PI / 180, st = [-BAR.pole + .06 * Math.cos(a), .06 * Math.sin(a)]; let esc = false; const t = trace(q => bar(q), st, { stop: n => { if (out(n)) return esc = true; return Math.hypot(n[0] - BAR.pole, n[1]) < .1; } }).filter(q => !inBar(q)); if (t.length < 4) continue; L.push(t); if (esc) L.push(t.map(([x, z]) => [-x, z]).reverse()); } return L;
}
// コイルの磁力線（I>0）。電流が大きいほど本数を多くする
export function coilLines(N) { const L = []; for (let j = 0; j < N; j++) for (const s of [1, -1]) { const r = .86 * Math.sqrt((j + .5) / N) * s; let esc = false; const h = trace(q => coil(q), [0, r], { stop: (n, q) => { if (out(n)) return esc = true; return q[0] > .3 && n[0] <= 0; } }); const m = h.map(([x, z]) => [-x, z]).reverse(); if (esc) L.push([...m, ...h.slice(1)]); else L.push([...m, ...h.slice(1)]); } return L; }
// 直線電流の磁力線の半径：間隔が 半径÷電流 に比例＝こみぐあいが磁界の強さに比例
export const wireRadii = I => { const o = []; if (Math.abs(I) < .05) return o; for (let r = .5; r < 2.75; r *= Math.exp(.82 / Math.abs(I))) o.push(r); return o; };

// ───── 電流が磁界から受ける力 F = I × B（フレミングの左手の法則と同じ）─────
export const force = (I, B) => cross(I, B);
// U字磁石：mag=1 で上がN極（磁界は下向き）。cur=1 で導線の電流は手前（z+）向き
export const swingF = (cur, mag) => { const I = [0, 0, cur], B = [0, -mag, 0]; return { I, B, F: force(I, B) }; };

// ───── モーター ─────
// 軸は z。th は辺アの角度（0＝右）。mag=1 で左がN極（磁界は右向き）。pol=1 で右のブラシが＋極
// 整流子あり：右のブラシにふれている側の辺に、いつも同じ向きの電流が流れる
export function motor(th, { pol = 1, mag = 1, comm = true, gap = 9 } = {}) {
  const c = Math.cos(th), g = Math.sin(gap * Math.PI / 180); const iA = comm ? (c > g ? -pol : c < -g ? pol : 0) : -pol;   // 辺アの電流：-1＝奥へ、+1＝手前へ
  const FA = force([0, 0, iA], [mag, 0, 0]), torque = 2 * c * FA[1]; return { iA, FA, FB: FA.map(v => -v), torque };   // torque>0 は正面から見て左回り
}
