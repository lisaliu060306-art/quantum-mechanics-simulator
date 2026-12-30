// Run with: node --test tests/physics.test.js
const test = require('node:test'), assert = require('node:assert');
const P = require('../tunneling/physics.js');
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, expected ${b}`);
const bk7 = P.GLASS.bk7[1], air = () => 1, prism = { prism: bk7, gap: air, lens: bk7 };

test('single barrier matches the textbook formula', () => {
  for (const [E, V, w] of [[2.2, 3, 0.25], [1, 5, 0.4], [0.5, 9, 0.1]]) {
    const k = Math.sqrt((V - E) / P.H2M);
    near(P.transmission(E, 'single', V, w), 1 / (1 + V * V * Math.sinh(k * w) ** 2 / (4 * E * (V - E))), 1e-12);
  }
});

test('the moving packet transmits what the exact average predicts, and loses no probability', () => {
  const pk = new P.Packet();
  for (const s of [{ E: 2.2, sigma: 1, kind: 'single', V: 3, w: 0.25 }, { E: 6, sigma: 1, kind: 'single', V: 4, w: 0.5 }]) {
    pk.reset(s); while (pk.t < pk.tEnd) pk.step();
    const [l, c, r] = pk.odds();
    near(l + c + r, 1, 1e-6, 'total');
    near(r, P.packetTransmission(s.E, s.sigma, s.kind, s.V, s.w), 0.003, 'transmitted');
  }
});

test('the gap formula matches an independent Fresnel calculation', () => {
  const C = (r, i = 0) => ({ r, i }), mul = (x, y) => C(x.r * y.r - x.i * y.i, x.r * y.i + x.i * y.r), add = (x, y) => C(x.r + y.r, x.i + y.i), sub = (x, y) => C(x.r - y.r, x.i - y.i);
  const div = (x, y) => { const m = y.r ** 2 + y.i ** 2; return C((x.r * y.r + x.i * y.i) / m, (x.i * y.r - x.r * y.i) / m); };
  const fresnel = (n, lam, deg, d, pol) => {
    const k = 2 * Math.PI / lam, s = n[0] * Math.sin(deg * Math.PI / 180);
    const q = n.map(m => { const v = m * m - s * s; return v >= 0 ? C(k * Math.sqrt(v)) : C(0, k * Math.sqrt(-v)); });
    const y = q.map((v, i) => mul(v, C(pol === 'p' ? 1 / n[i] ** 2 : 1))), r = (u, v) => div(sub(u, v), add(u, v));
    const a = r(y[0], y[1]), b = r(y[1], y[2]), f = Math.exp(-2 * q[1].i * d), ph = C(f * Math.cos(2 * q[1].r * d), f * Math.sin(2 * q[1].r * d));
    const R = div(add(a, mul(b, ph)), add(C(1), mul(mul(a, b), ph)));
    return 1 - R.r ** 2 - R.i ** 2;
  };
  for (const n1 of [1.46, 1.52, 1.78]) for (const n2 of [1, 1.333]) for (const n3 of [1.3, 1.52, 1.78]) for (const deg of [25, 45, 60, 75]) for (const d of [0, 50, 200, 600]) for (const pol of ['s', 'p'])
    near(P.gapT({ prism: () => n1, gap: () => n2, lens: () => n3 }, 532, deg, d, pol), fresnel([n1, n2, n3], 532, deg, d, pol), 1e-10);
});

test('an air gap and its matched electron barrier transmit the same share', () => {
  for (const lam of [405, 532, 635]) {
    const e = P.asElectron(prism, lam, 60, 150, 5);
    near(P.transmission(e.E, 'single', 5, e.w), P.gapT(prism, lam, 60, 150, 's'), 1e-10);
  }
});

test('glass data gives the catalogue index at 587.6 nm', () => {
  for (const [k, n] of [['bk7', 1.5168], ['silica', 1.45846], ['sf10', 1.72825], ['sf11', 1.78472]]) near(P.GLASS[k][1](587.6), n, 1e-4, k);
});
