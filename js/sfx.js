// 音はすべて Web Audio で合成する
let ac = null, out = null; export const sfx = { on: true };
export function wake() {
  try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); } catch (e) { ac = null; }
}
function tone(f, t, len, vol, type = 'sine', f2) {
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + len);
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + len); o.connect(g).connect(out); o.start(s); o.stop(s + len + .02);
}
function noise(t, len, vol, f0, f1) {
  const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(), w = ac.currentTime + t; s.buffer = b; q.type = 'bandpass'; q.Q.value = 1.2; q.frequency.setValueAtTime(f0, w); q.frequency.exponentialRampToValueAtTime(f1, w + len);
  g.gain.setValueAtTime(vol, w); g.gain.exponentialRampToValueAtTime(.0001, w + len); s.connect(q).connect(g).connect(out); s.start(w);
}
const S = {
  tap: () => tone(620, 0, .09, .22, 'triangle'), tick: () => tone(1150, 0, .05, .1, 'triangle'), mark: () => { tone(740, 0, .1, .2, 'triangle'); tone(1110, .06, .16, .16, 'triangle'); }, line: () => { noise(0, .9, .16, 700, 2600); tone(392, 0, .9, .07, 'sine', 784); }, swap: () => { noise(0, .55, .22, 400, 3000); tone(330, .05, .5, .09, 'sine', 880); },
  good: () => [659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .08, .4, .2, 'triangle')), hmm: () => { tone(440, 0, .2, .18, 'sine'); tone(392, .16, .3, .18, 'sine'); }, end: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .11, .4, .2, 'triangle')),
};
export function play(k) { if (!sfx.on || !ac || ac.state !== 'running') return; try { S[k](); } catch (e) { /* 音が出なくても続ける */ } }
