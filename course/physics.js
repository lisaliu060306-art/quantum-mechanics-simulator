'use strict';
// Physics for the course. Frequencies in GHz, capacitance in fF, inductance in nH, current in nA, time in ns, length in mm unless named otherwise.
const PI = Math.PI, K = { e: 1.602176634e-19, h: 6.62607015e-34, c: 299792458 };
const PHI0 = K.h / (2 * K.e);
const EC_FF = K.e * K.e / (2 * K.h) * 1e15 / 1e9; // EC in GHz = EC_FF / C in fF
const EJ_NA = PHI0 / (2 * PI) / K.h * 1e-9 / 1e9; // EJ in GHz = EJ_NA * Ic in nA
const ecOf = C => EC_FF / C, ejOf = I => EJ_NA * I, ljOf = I => PHI0 / (2 * PI) / (I * 1e-9) * 1e9; // nH
const icOf = R => PI * 180e-6 / (2 * R * 1e3) * 1e9; // Ambegaokar-Baratoff for aluminium, gap 180 microvolts, R in kilohm

const arr0 = (n, f) => Array.from({ length: n }, () => Array.from({ length: n }, f));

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
// Quarter- or half-wave resonator seen as an LC circuit at its open end: capacitance in fF, inductance in nH
const lineC = (f, half = false, Z = 50) => PI / ((half ? 2 : 4) * 2 * PI * f * 1e9 * Z) * 1e15;
const lineL = (f, half = false, Z = 50) => 1e24 / ((2 * PI * f * 1e9) ** 2 * lineC(f, half, Z)); // nH, with C in fF
// Black-box model of a grounded transmon (LJ, C), a quarter-wave resonator (fr) joined by Cg, and a 50 ohm feed line joined by Cc.
// Imaginary part of the admittance across the junction, in millisiemens
function admittance({ LJ, C, Cg, fr, Cc }, f) {
  const w = 2 * PI * f * 1e9, Yr = w * (lineC(fr) + Cc) * 1e-15 - 1 / (w * lineL(fr) * 1e-9), Yg = w * Cg * 1e-15;
  return (w * C * 1e-15 - 1 / (w * LJ * 1e-9) + Yg * Yr / (Yg + Yr)) * 1e3;
}
// The two modes of that circuit: frequency, phase swing across the junction, linewidth into the feed line in MHz
function modes({ LJ, C, Cg, fr, Cc }) {
  const k = [Math.sqrt(LJ), Math.sqrt(lineL(fr))], M = [[(C + Cg) * k[0] ** 2, -Cg * k[0] * k[1]], [-Cg * k[0] * k[1], (lineC(fr) + Cg + Cc) * k[1] ** 2]], hb = K.h / (2 * PI);
  const { E, V } = eigen(M); // eigenvalues are 1/w^2 in nH fF
  return E.map((x, i) => { const w = 1e12 / Math.sqrt(x), v = V[i].map((u, j) => u * k[j] / Math.sqrt(x) / Math.sqrt(1e-15)); return { f: w / (2 * PI) / 1e9, phi: Math.abs(v[0]) * Math.sqrt(hb / (2 * w)) / (hb / (2 * K.e)), kappa: (w * Cc * 1e-15) ** 2 * 50 * v[1] ** 2 / (2 * PI) / 1e6 }; }).sort((a, b) => b.phi - a.phi); // the qubit first
}
// The same model with a floating qubit: two islands (1 and 2) joined by the junction, neither one grounded.
// CJ joins the islands, C1 and C2 go to ground, Cg joins island 1 to the resonator's open end. `half` picks a half-wave resonator.
function floating({ LJ, CJ, C1, C2, Cg, fr, Cc, half }) {
  const C = [[lineC(fr, half) + Cc + Cg, -Cg, 0], [-Cg, Cg + C1 + CJ, -CJ], [0, -CJ, CJ + C2]], k = 1 / LJ, Kx = [[1 / lineL(fr, half), 0, 0], [0, k, -k], [0, -k, k]];
  return { C, Kx };
}
// Imaginary part of the admittance between the two islands, everything else left open, in millisiemens
function floatAdmittance(p, f) {
  const { C, Kx } = floating(p), w = 2 * PI * f * 1e9, A = C.map((r, i) => r.map((c, j) => w * c * 1e-15 - Kx[i][j] * 1e9 / w)), v = solve3(A, [0, 1, -1]);
  return 1e3 / (v[1] - v[2]);
}
function solve3(A, b) { const d = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = d(A); return [0, 1, 2].map(k => d(A.map((r, i) => r.map((v, j) => j === k ? b[i] : v))) / D); }
function floatModes(p) {
  const { C, Kx } = floating(p), c = eigen(C), R = C.map((_, i) => C.map((__, j) => c.V.reduce((s, v, n) => s + v[i] * v[j] / Math.sqrt(c.E[n]), 0))); // C^(-1/2)
  const mm = (A, B) => A.map(a => B[0].map((_, j) => a.reduce((s, v, n) => s + v * B[n][j], 0))), { E, V } = eigen(mm(mm(R, Kx), R)), hb = K.h / (2 * PI);
  return [1, 2].map(i => { const w = 1e12 * Math.sqrt(E[i]), v = R.map(r => r.reduce((s, x, n) => s + x * V[i][n], 0) / Math.sqrt(1e-15)); return { f: w / (2 * PI) / 1e9, phi: Math.abs(v[1] - v[2]) * Math.sqrt(hb / (2 * w)) / (hb / (2 * K.e)), kappa: (w * p.Cc * 1e-15) ** 2 * 50 * v[0] ** 2 / (2 * PI) / 1e6 }; }).sort((a, b) => b.phi - a.phi);
}
// Energy levels of the modes once the junction's cosine is put back, keeping `levels` states of the qubit and `m` of the resonator
function blackBox(p, levels = 8, order = 10, m = 3) {
  const [q, r] = p.CJ ? floatModes(p) : modes(p), EJ = PHI0 ** 2 / (4 * PI * PI * p.LJ * 1e-9) / K.h / 1e9, d = levels * m, at = (i, j) => i * m + j;
  const mul = (A, B) => A.map(a => B[0].map((_, j) => a.reduce((s, v, n) => s + (v && v * B[n][j]), 0)));
  const X = arr0(d, () => 0), H = arr0(d, () => 0);
  for (let i = 0; i < levels; i++) for (let j = 0; j < m; j++) { const a = at(i, j); H[a][a] = q.f * i + r.f * j; if (i + 1 < levels) X[a][at(i + 1, j)] = X[at(i + 1, j)][a] = q.phi * Math.sqrt(i + 1); if (j + 1 < m) X[a][at(i, j + 1)] = X[at(i, j + 1)][a] = r.phi * Math.sqrt(j + 1); }
  const X2 = mul(X, X); let P = X2, fact = 2;
  for (let n = 4; n <= order; n += 2) { P = mul(P, X2); fact *= (n - 1) * n; const c = (n % 4 ? 1 : -1) * EJ / fact; for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) H[a][b] += c * P[a][b]; }
  const { E, V } = eigen(H), level = (i, j) => { let best = 0; V.forEach((v, n) => { if (Math.abs(v[at(i, j)]) > Math.abs(V[best][at(i, j)])) best = n; }); return E[best]; }, g = level(0, 0), a = level(1, 0) - g;
  const out = { q, r, EJ, fq: a, anh: levels > 2 ? level(2, 0) - g - 2 * a : NaN };
  if (m > 1) { const b = level(0, 1) - g; out.fr = b; out.chi = level(1, 1) - g - a - b; if (m > 2) out.self = level(0, 2) - g - 2 * b; }
  return out;
}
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
if (typeof module !== 'undefined') module.exports = { K, ecOf, ejOf, ljOf, icOf, lcFreq, lcVzpf, eigen, transmon, squid, pair, cpwZ, quarter, gRes, chi, purcell, t1Q, pairReadout, piPulse, design, lineC, lineL, admittance, modes, floatAdmittance, floatModes, blackBox };
