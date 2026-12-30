// Pure physics, no page code. Units: nm, fs, eV for the electron; nm for light.
const HB = 0.6582119569;          // hbar, eV fs
const H2M = 0.0380998212;         // hbar^2 / 2m for an electron, eV nm^2
const HM = 2 * H2M / HB;          // hbar / m, nm^2 / fs

const kOf = E => Math.sqrt(E / H2M);
const vOf = E => HM * kOf(E);

// Barrier as a list of [start, end, height]. The double barrier is two walls around a 0.6 nm gap.
const WELL = 0.6;
function walls(kind, V, w) {
  return kind === 'double'
    ? [[-WELL / 2 - w, -WELL / 2, V], [WELL / 2, WELL / 2 + w, V]]
    : [[-w / 2, w / 2, V]];
}

// Exact transmission at one energy: carry (psi, psi') through each constant region.
function transmission(E, kind, V, w) {
  const k = kOf(E);
  let m = [1, 0, 0, 1];
  const step = (U, L) => {
    const q2 = (E - U) / H2M, q = Math.sqrt(Math.abs(q2));
    let c, s, d;
    if (q < 1e-7) { c = 1; s = L; d = 0; }
    else if (q2 > 0) { c = Math.cos(q * L); s = Math.sin(q * L) / q; d = -q * Math.sin(q * L); }
    else { c = Math.cosh(q * L); s = Math.sinh(q * L) / q; d = q * Math.sinh(q * L); }
    const [a, b, e, f] = m;
    m = [c * a + s * e, c * b + s * f, d * a + c * e, d * b + c * f];
  };
  const W = walls(kind, V, w);
  W.forEach(([a, b, U], i) => { if (i) step(0, a - W[i - 1][1]); step(U, b - a); });
  return 4 / ((m[0] + m[3]) ** 2 + (m[2] / k - k * m[1]) ** 2);
}

// The packet holds a spread of energies, so its transmission is a weighted average.
function packetTransmission(E, sigma, kind, V, w) {
  const k0 = kOf(E), sk = 1 / (2 * sigma);
  let top = 0, sum = 0;
  for (let i = -100; i <= 100; i++) {
    const k = k0 + i / 100 * 5 * sk;
    if (k <= 0.02) continue;
    const g = Math.exp(-((k - k0) ** 2) / (2 * sk * sk));
    sum += g; top += g * transmission(k * k * H2M, kind, V, w);
  }
  return top / sum;
}

// In-place radix-2 FFT with precomputed twiddles.
function makeFFT(n) {
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), rev = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n); }
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i >> b & 1) r |= 1 << (bits - 1 - b); rev[i] = r; }
  return (re, im, sign) => {
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let s = 2; s <= n; s <<= 1) {
      const h = s >> 1, st = n / s;
      for (let i = 0; i < n; i += s) for (let j = 0, k = 0; j < h; j++, k += st) {
        const c = cos[k], d = sign * sin[k], a = i + j, b = a + h;
        const x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c;
        re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
      }
    }
    if (sign > 0) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  };
}

// Time-dependent Schrodinger equation by the split-operator method.
// Waves leaving the box are absorbed near its ends and still counted as left or right.
class Packet {
  constructor() {
    this.n = 2048; this.L = 48; this.dx = this.L / this.n; this.dt = 0.004; this.x0 = -6;
    this.re = new Float64Array(this.n); this.im = new Float64Array(this.n);
    this.x = Float64Array.from({ length: this.n }, (_, i) => -this.L / 2 + i * this.dx);
    this.fft = makeFFT(this.n);
    this.vc = new Float64Array(this.n); this.vs = new Float64Array(this.n);
    this.tc = new Float64Array(this.n); this.ts = new Float64Array(this.n);
    this.mask = this.x.map(x => { const a = (Math.abs(x) - 19) / 5; return a > 0 ? Math.cos(a * Math.PI / 2) ** 0.02 : 1; });
    for (let i = 0; i < this.n; i++) {
      const k = 2 * Math.PI * (i < this.n / 2 ? i : i - this.n) / this.L, p = H2M * k * k * this.dt / HB;
      this.tc[i] = Math.cos(p); this.ts[i] = -Math.sin(p);
    }
  }
  reset({ E, sigma, kind, V, w }) {
    this.t = 0; this.outL = 0; this.outR = 0;
    this.walls = walls(kind, V, w);
    this.tEnd = (Math.abs(this.x0) + 7.5) / vOf(E) * (kind === 'double' ? 1.5 : 1);  // a double barrier leaks slowly
    const k = kOf(E), { x, dx, re, im } = this;
    let s = 0;
    for (let i = 0; i < this.n; i++) {
      const g = Math.exp(-((x[i] - this.x0) ** 2) / (4 * sigma * sigma));
      re[i] = g * Math.cos(k * x[i]); im[i] = g * Math.sin(k * x[i]); s += g * g * dx;
      let U = 0;                                   // average the wall over the grid cell
      for (const [a, b, h] of this.walls) U += h * Math.max(0, Math.min(b, x[i] + dx / 2) - Math.max(a, x[i] - dx / 2)) / dx;
      const p = U * this.dt / (2 * HB); this.vc[i] = Math.cos(p); this.vs[i] = -Math.sin(p);
    }
    s = 1 / Math.sqrt(s);
    for (let i = 0; i < this.n; i++) { re[i] *= s; im[i] *= s; }
  }
  mul(c, s) { const { re, im } = this; for (let i = 0; i < this.n; i++) { const a = re[i], b = im[i]; re[i] = a * c[i] - b * s[i]; im[i] = a * s[i] + b * c[i]; } }
  step() {
    const { re, im, mask, dx } = this;
    this.mul(this.vc, this.vs); this.fft(re, im, -1); this.mul(this.tc, this.ts); this.fft(re, im, 1); this.mul(this.vc, this.vs);
    for (let i = 0; i < this.n; i++) if (mask[i] < 1) {
      const p = (re[i] ** 2 + im[i] ** 2) * dx, m = mask[i];
      if (this.x[i] < 0) this.outL += p * (1 - m * m); else this.outR += p * (1 - m * m);
      re[i] *= m; im[i] *= m;
    }
    this.t += this.dt;
  }
  odds() {                                          // probability left of, inside and right of the barrier
    const a = this.walls[0][0], b = this.walls[this.walls.length - 1][1];
    let l = this.outL, c = 0, r = this.outR;
    for (let i = 0; i < this.n; i++) { const p = (this.re[i] ** 2 + this.im[i] ** 2) * this.dx; if (this.x[i] < a) l += p; else if (this.x[i] > b) r += p; else c += p; }
    return [l, c, r];
  }
  sample() {                                        // one position measurement, by the Born rule
    let u = Math.random() * (1 - this.outL - this.outR);
    for (let i = 0; i < this.n; i++) { u -= (this.re[i] ** 2 + this.im[i] ** 2) * this.dx; if (u <= 0) return this.x[i]; }
    return this.x[this.n - 1];
  }
}

// ---- Light crossing an air gap between two pieces of glass ----

// Refractive index against wavelength in nm, from published Sellmeier coefficients.
const sellmeier = (b, c) => lam => { const l = (lam / 1000) ** 2; return Math.sqrt(1 + b.reduce((s, x, i) => s + x * l / (l - c[i]), 0)); };
const GLASS = {
  bk7: ['N-BK7 crown glass', sellmeier([1.03961212, 0.231792344, 1.01046945], [0.00600069867, 0.0200179144, 103.560653])],
  silica: ['Fused silica', sellmeier([0.6961663, 0.4079426, 0.8974794], [0.0684043 ** 2, 0.1162414 ** 2, 9.896161 ** 2])],
  sf10: ['SF10 flint glass', sellmeier([1.62153902, 0.256287842, 1.64447552], [0.0122241457, 0.0595736775, 147.468793])],
  sf11: ['N-SF11 flint glass', sellmeier([1.73759695, 0.313747346, 1.89878101], [0.013188707, 0.0623068142, 155.23629])]};

// o = { prism, gap, lens }: each a function giving the index at a wavelength.
const critical = (o, lam) => { const r = o.gap(lam) / o.prism(lam); return r < 1 ? Math.asin(r) * 180 / Math.PI : 90; };
function gapWave(o, lam, deg) {
  const n = o.prism(lam), ng = o.gap(lam), nl = o.lens(lam), k = 2 * Math.PI / lam, s = n * Math.sin(deg * Math.PI / 180);
  return { n, ng, nl, kx: k * s, q: k * n * Math.cos(deg * Math.PI / 180),
    k2: k * k * (s * s - ng * ng),        // above 0: the gap is forbidden
    l2: k * k * (nl * nl - s * s) };      // below 0: the lens glass is forbidden too
}
function gapT(o, lam, deg, d, pol) {
  if (pol === 'u') return (gapT(o, lam, deg, d, 's') + gapT(o, lam, deg, d, 'p')) / 2;
  const { n, ng, nl, q, k2, l2 } = gapWave(o, lam, deg); if (l2 <= 0) return 0;
  const kap = Math.sqrt(Math.abs(k2)) || 1e-9, p = pol === 'p', a = p ? q / n ** 2 : q, c = Math.sqrt(l2) / (p ? nl ** 2 : 1), b = kap / (p ? ng ** 2 : 1), u = Math.min(300, kap * d);
  const C = k2 > 0 ? Math.cosh(u) : Math.cos(kap * d), H = k2 > 0 ? Math.sinh(u) : Math.sin(kap * d);
  return 4 * a * c / ((a + c) ** 2 * C * C + (b - (k2 > 0 ? 1 : -1) * a * c / b) ** 2 * H * H);
}
// Share of a Gaussian beam (1/e^2 radius w mm) that crosses. R is the curvature radius in mm, g0 the closest gap in nm.
// shape: 'dome' touches at a point, 'cyl' along a line across the plane of incidence, 'flat' everywhere.
function beamShare(o, lam, deg, pol, w, R, g0, shape = 'dome') {
  if (shape === 'flat') return gapT(o, lam, deg, g0, pol);
  const c = Math.cos(deg * Math.PI / 180), rMax = 3 * w / c, N = 700, M = 24;
  let s = 0;
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, r = rMax * u * u, dr = rMax * 2 * u / N, T = gapT(o, lam, deg, g0 + r * r / (2 * R) * 1e6, pol);   // finer steps near contact
    if (shape === 'cyl') { s += T * 2 * Math.exp(-2 * (r * c / w) ** 2) * dr; continue; }
    let ring = 0;
    for (let j = 0; j < M; j++) { const f = (j + 0.5) / M * Math.PI / 2; ring += Math.exp(-2 * r * r * ((Math.cos(f) * c) ** 2 + Math.sin(f) ** 2) / (w * w)); }
    s += T * ring / M * 2 * Math.PI * r * dr;
  }
  return shape === 'cyl' ? s * c / w * Math.sqrt(2 / Math.PI) : s * 2 * c / (Math.PI * w * w);
}
// Same barrier for an electron, when prism and lens are the same glass: matches kappa*d and kappa/k,
// so s-polarized transmission is identical.
function asElectron(o, lam, deg, d, V) {
  const { q, k2 } = gapWave(o, lam, deg), E = V * q * q / (q * q + k2);
  return { E, w: Math.sqrt(k2) * d / Math.sqrt((V - E) / H2M) };
}
if (typeof module !== 'undefined') module.exports = { kOf, vOf, transmission, packetTransmission, Packet, GLASS, critical, gapWave, gapT, beamShare, asElectron, H2M };
