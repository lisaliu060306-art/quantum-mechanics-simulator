// Run with: node --test
const test = require('node:test'), assert = require('node:assert');
const D = require('../dual-rail/physics.js');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, expected ${b}`);
const quiet = { d: 0, ph: 0, TA: 1e12, TB: 1e12, Tp: 1e12 }, end = o => D.evolve(o).at(-1);

test('swapping follows the Rabi formula, in and out of tune', () => {
  for (const [g, d] of [[1, 0], [1, 2], [0.4, -3], [3, 4]]) {
    const w = Math.sqrt(4 * g * g + d * d);
    D.evolve({ ...quiet, start: 'A', g, d, on: 9, span: 2 }).forEach((r, i) => near(r[1], 4 * g * g / (w * w) * Math.sin(Math.PI * w * 2 * i / 600) ** 2, 1e-6));
  }
});

test('a pulse of 1/(4g) is a full swap and 1/(8g) is a half swap about the axis set by the coupling phase', () => {
  near(end({ ...quiet, start: 'A', g: 0.7, on: 1 / 2.8, span: 1 })[1], 1, 1e-7);
  const half = ph => D.bloch(end({ ...quiet, start: 'A', g: 0.7, ph, on: 1 / 5.6, span: 1 }));
  half(0).forEach((v, i) => near(v, [0, -1, 0][i], 1e-6)); // quarter turn about +x takes +z to -y
  half(Math.PI / 2).forEach((v, i) => near(v, [1, 0, 0][i], 1e-6)); // about +y takes +z to +x
});

test('detuning turns the phase the right way', () => {
  D.bloch(end({ ...quiet, start: 'plus', g: 1, d: 1, on: 0, span: 0.25 })).forEach((v, i) => near(v, [0, 1, 0][i], 1e-6));
});

test('equal loss shrinks the photon but leaves the surviving qubit pure', () => {
  const r = end({ ...quiet, start: 'A', g: 1.3, d: 0.6, on: 4, span: 4, TA: 2, TB: 2 });
  near(r[0] + r[1], Math.exp(-2), 1e-7); near(Math.hypot(...D.bloch(r)), 1, 1e-6);
});

test('the check formula agrees with the master equation averaged over six states', () => {
  const o = { t: 3, TA: 4, TB: 11, Tp: 7 }, e = D.check({ ...o, miss: 0, alarm: 0 });
  let right = 0, here = 0;
  for (const s of Object.keys(D.START)) { const r = end({ ...quiet, ...o, start: s, g: 0, on: 0, span: 3 }), q = D.START[s]; here += (r[0] + r[1]) / 6; right += (q[0] * r[0] + q[1] * r[1] + 2 * (q[2] * r[2] + q[3] * r[3])) / 6; }
  near(e.kept, here, 1e-7); near(e.good, right, 1e-7); near(e.good + e.silent + e.caught, 1, 1e-12);
});

test('missed losses and false alarms are counted, and equal loss alone leaves no hidden error', () => {
  const o = { t: 5, TA: 20, TB: 20, Tp: 1e12 }, L = 1 - Math.exp(-0.25);
  near(D.check({ ...o, miss: 0, alarm: 0 }).dual, 0, 1e-9);
  const e = D.check({ ...o, miss: 0.1, alarm: 0.2 }); near(e.silent, 0.1 * L, 1e-9); near(e.good, 0.8 * (1 - L), 1e-9);
});

test('coupled rails: gap, slope and slow-noise memory', () => {
  near(D.gap(90, 0), 180, 1e-12); near(D.slope(90, 50), (D.gap(90, 50.01) - D.gap(90, 49.99)) / 0.02, 1e-6);
  near(D.slowCoherence(0, 1e6, 0.05, D.bareT2(0.05) / Math.SQRT2), Math.exp(-1), 1e-3, 'uncoupled pair sees both noises');
  const s = 0.05, g = 90; // closed form when noise is much smaller than g
  near(D.coupledT2(g, 0, s) / (Math.sqrt(Math.exp(4) - 1) * g / (Math.PI * 2 * s * s)), 1, 0.01);
});

test('repetition code matches the binomial sum, and flagged errors only fail when nothing survives', () => {
  near(D.codeFails(3, 0.1, 0), 3 * 0.01 * 0.9 + 0.001, 1e-12);
  near(D.codeFails(5, 0.2, 1), 0.2 ** 5 / 2, 1e-12); near(D.codeFails(1, 0.3, 0), 0.3, 1e-12);
});
