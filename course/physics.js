'use strict';
// Physics for the course. Frequencies in GHz, capacitance in fF, inductance in nH, current in nA, time in ns, length in mm unless named otherwise.
const PI = Math.PI, K = { e: 1.602176634e-19, h: 6.62607015e-34, c: 299792458 };
const PHI0 = K.h / (2 * K.e);
const EC_FF = K.e * K.e / (2 * K.h) * 1e15 / 1e9; // EC in GHz = EC_FF / C in fF
const EJ_NA = PHI0 / (2 * PI) / K.h * 1e-9 / 1e9; // EJ in GHz = EJ_NA * Ic in nA
const ecOf = C => EC_FF / C, ejOf = I => EJ_NA * I, ljOf = I => PHI0 / (2 * PI) / (I * 1e-9) * 1e9; // nH
const icOf = R => PI * 180e-6 / (2 * R * 1e3) * 1e9; // Ambegaokar-Baratoff for aluminium, gap 180 microvolts, R in kilohm

// LC circuit
const lcFreq = (L, C) => 1 / (2 * PI * Math.sqrt(L * 1e-9 * C * 1e-15)) / 1e9;
const lcVzpf = (L, C) => Math.sqrt(K.h * lcFreq(L, C) * 1e9 / (2 * C * 1e-15)) * 1e6; // microvolts

// Eigenvalues and vectors of a small real symmetric matrix (Jacobi), sorted from lowest
function eigen(M) {
  const n = M.length, A = M.map(r => r.slice()), V = A.map((_, i) => A.map((__, j) => +(i === j)));
  for (let sweep = 0; sweep < 80; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) off += A[i][j] ** 2;
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-18) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - s * y; A[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - s * y; A[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
  }
  const o = A.map((r, i) => i).sort((a, b) => A[a][a] - A[b][b]);
  return { E: o.map(i => A[i][i]), V: o.map(i => V.map(r => r[i])) };
}
// Transmon in the charge basis: 4 EC (n - ng)^2 - EJ cos(phase)
function transmon(EJ, EC, ng = 0, N = 9) {
  const d = 2 * N + 1, M = Array.from({ length: d }, (_, i) => Array.from({ length: d }, (__, j) => i === j ? 4 * EC * (i - N - ng) ** 2 : Math.abs(i - j) === 1 ? -EJ / 2 : 0));
  const { E, V } = eigen(M), n01 = Math.abs(V[0].reduce((s, v, i) => s + v * V[1][i] * (i - N), 0));
  return { E, f: E[1] - E[0], a: E[2] - 2 * E[1] + E[0], n01 };
}
const squid = (EJ, flux, d = 0) => EJ * Math.sqrt(Math.cos(PI * flux) ** 2 + d * d * Math.sin(PI * flux) ** 2);

// Two transmons joined by a coupling capacitor, from the exact capacitance matrix. g in GHz.
function pair(C1, C2, Cc, I1, I2) {
  const a = C1 + Cc, b = C2 + Cc, D = a * b - Cc * Cc, e1 = EC_FF * b / D, e2 = EC_FF * a / D, e12 = EC_FF * Cc / D;
  const A = transmon(ejOf(I1), e1), B = transmon(ejOf(I2), e2);
  return { A, B, EC1: e1, EC2: e2, g: 8 * e12 * A.n01 * B.n01 };
}
// Coplanar waveguide: centre strip w, gap s, silicon below
function ellipK(k) { let a = 1, b = Math.sqrt(1 - k * k); while (Math.abs(a - b) > 1e-14) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return PI / (2 * a); }
const EPS = (1 + 11.45) / 2;
const cpwZ = (w, s) => { const k = w / (w + 2 * s); return 30 * PI / Math.sqrt(EPS) * ellipK(Math.sqrt(1 - k * k)) / ellipK(k); };
const quarter = f => K.c / Math.sqrt(EPS) / (4 * f * 1e9) * 1e3; // mm
// Transmon to quarter-wave resonator, through Cg, with total transmon capacitance C. GHz.
const gRes = (Cg, C, n01, fr, Z = 50) => { const Cr = PI / (4 * 2 * PI * fr * 1e9 * Z), V = Math.sqrt(K.h * fr * 1e9 / (2 * Cr)); return 2 * K.e * n01 * Cg / C * V / K.h / 1e9; };
const chi = (g, det, a) => g * g * a / (det * (det + a)); // det = fq - fr
const purcell = (g, det, kappa) => (det / g) ** 2 / (2 * PI * kappa * 1e9) * 1e6; // microseconds, kappa in GHz
const t1Q = (Q, f) => Q / (2 * PI * f * 1e9) * 1e6; // microseconds
// Resonator frequency for each state of a coupled pair, by diagonalizing blocks of fixed excitation number.
function pairReadout({ fa, fb, aa, ab, g, fr, ga, gb }) {
  const block = N => {
    const S = []; for (let i = 0; i <= N; i++) for (let j = 0; i + j <= N; j++) S.push([i, j, N - i - j]);
    const M = S.map(x => S.map(y => {
      if (x === y) return fa * x[0] + aa / 2 * x[0] * (x[0] - 1) + fb * x[1] + ab / 2 * x[1] * (x[1] - 1) + fr * x[2];
      const d = [0, 1, 2].map(k => x[k] - y[k]), up = d.indexOf(1), dn = d.indexOf(-1);
      if (up < 0 || dn < 0 || d.some(v => Math.abs(v) > 1)) return 0;
      const w = up + dn === 1 ? g : up + dn === 2 ? ga : gb; return w * Math.sqrt(x[up] * y[dn]);
    }));
    return { S, ...eigen(M) };
  };
  const one = block(1), two = block(2), near = (B, want) => { let best = -1, at = 0; B.V.forEach((v, i) => { const o = Math.abs(want.reduce((s, w, k) => s + w * v[k], 0)); if (o > best) { best = o; at = i; } }); return at; };
  const el = (B, i, j, r) => B.S.findIndex(s => s[0] === i && s[1] === j && s[2] === r), vac = one.S.map(s => +(s[2] === 1)), ir = near(one, vac);
  const pairs = [0, 1, 2].filter(i => i !== ir), out = { empty: one.E[ir] };
  pairs.forEach((i, k) => { // the pair state with one photon added
    const w = two.S.map(() => 0); one.S.forEach((s, m) => { const t = el(two, s[0], s[1], s[2] + 1); w[t] = one.V[i][m]; });
    out[k ? 'high' : 'low'] = two.E[near(two, w)] - one.E[i]; out[k ? 'Eh' : 'El'] = one.E[i];
    out[k ? 'mixh' : 'mixl'] = one.V[i][el(one, 0, 0, 1)] ** 2;
  });
  return out;
}
// A Gaussian pi pulse on a three-level transmon. T is the full length in ns (four standard deviations), a the anharmonicity in GHz.
function piPulse(T, a, drag, scale = 1, n = 400) {
  const s = T / 4, off = Math.exp(-2), raw = t => Math.exp(-((t - T / 2) ** 2) / (2 * s * s)) - off;
  let area = 0; for (let i = 0; i < 2000; i++) area += raw((i + 0.5) * T / 2000) * T / 2000;
  const amp = PI * scale / area, al = 2 * PI * a, W = t => amp * raw(t), dW = t => -amp * (t - T / 2) / (s * s) * Math.exp(-((t - T / 2) ** 2) / (2 * s * s));
  const r2 = Math.SQRT2, f = (t, y) => { // y = re, im pairs for levels 0, 1, 2
    const x = W(t) / 2, q = drag ? -dW(t) / al / 2 : 0, m = [[0, 0], [0, 0], [0, 0]];
    const add = (i, hr, hi, j) => { m[i][0] += hr * y[2 * j] - hi * y[2 * j + 1]; m[i][1] += hr * y[2 * j + 1] + hi * y[2 * j]; };
    add(0, x, -q, 1); add(1, x, q, 0); add(1, r2 * x, -r2 * q, 2); add(2, r2 * x, r2 * q, 1); add(2, al, 0, 2);
    return m.flatMap(([re, im]) => [im, -re]);
  };
  let y = [1, 0, 0, 0, 0, 0]; const m = Math.max(n, Math.ceil(T * Math.abs(al) * 12)), h = T / m, tr = [], go = (y, k, c) => y.map((v, i) => v + k[i] * c), every = Math.max(1, Math.floor(m / 100));
  for (let i = 0; i < m; i++) {
    if (i % every === 0) tr.push([i * h, W(i * h) / 2 / PI, y[0] ** 2 + y[1] ** 2, y[2] ** 2 + y[3] ** 2, y[4] ** 2 + y[5] ** 2]);
    const t = i * h, a1 = f(t, y), a2 = f(t + h / 2, go(y, a1, h / 2)), a3 = f(t + h / 2, go(y, a2, h / 2)), a4 = f(t + h, go(y, a3, h));
    y = y.map((v, j) => v + h * (a1[j] + 2 * a2[j] + 2 * a3[j] + a4[j]) / 6);
  }
  return { p1: y[2] ** 2 + y[3] ** 2, leak: y[4] ** 2 + y[5] ** 2, p0: y[0] ** 2 + y[1] ** 2, trace: tr };
}

// The whole chip. Capacitances to ground CA, CB; coupling Cc; junction resistances RA, RB in kilohm; resonator fr, coupling capacitors GA, GB, coupling quality factor Qc, material quality factor Qi.
function design(p) {
  const a = p.CA + p.GA, b = p.CB + p.GB, IA = icOf(p.RA), IB = icOf(p.RB), q = pair(a, b, p.Cc, IA, IB);
  const ga = gRes(p.GA, a + p.Cc, q.A.n01, p.fr), gb = gRes(p.GB, b + p.Cc, q.B.n01, p.fr), kappa = p.fr / p.Qc;
  const r = pairReadout({ fa: q.A.f, fb: q.B.f, aa: q.A.a, ab: q.B.a, g: q.g, fr: p.fr, ga, gb });
  const T = (E, mix) => 1 / (2 * PI * E * 1e9 / p.Qi * 1e-6 + 2 * PI * kappa * 1e9 * mix * 1e-6);
  return { IA, IB, fa: q.A.f, fb: q.B.f, aa: q.A.a, ab: q.B.a, rA: ejOf(IA) / q.EC1, rB: ejOf(IB) / q.EC2, g: q.g, det: q.A.f - q.B.f, split: r.Eh - r.El, ga, gb, kappa,
    shiftL: r.low - r.empty, shiftH: r.high - r.empty, TL: T(r.El, r.mixl), TH: T(r.Eh, r.mixh), len: quarter(p.fr), slope: (q.A.f - q.B.f) / Math.hypot(q.A.f - q.B.f, 2 * q.g) };
}
if (typeof module !== 'undefined') module.exports = { K, ecOf, ejOf, ljOf, icOf, lcFreq, lcVzpf, eigen, transmon, squid, pair, cpwZ, quarter, gRes, chi, purcell, t1Q, pairReadout, piPulse, design };
