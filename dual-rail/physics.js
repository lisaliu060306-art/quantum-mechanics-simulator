'use strict';
// All the physics on the dual-rail page. Times in microseconds, frequencies in MHz (ordinary, not angular).
const TAU = 2 * Math.PI;

// One excitation shared by rails A and B, written as a density matrix:
// a = <10|rho|10>, b = <01|rho|01>, re + i im = <10|rho|01>, and 1 - a - b is the chance that the excitation is lost.
const START = {
  A: [1, 0, 0, 0], B: [0, 1, 0, 0],
  plus: [0.5, 0.5, 0.5, 0], minus: [0.5, 0.5, -0.5, 0], plusi: [0.5, 0.5, 0, -0.5], minusi: [0.5, 0.5, 0, 0.5]
};

// Master equation: H/h = (d/2) Z + g (cos(ph) X + sin(ph) Y), loss 1/T1 from each rail, and pure dephasing 1/Tphi between them.
function rate([a, b, re, im], g, d, ph, kA, kB, kP) {
  const hx = TAU * g * Math.cos(ph), hy = TAU * g * Math.sin(ph), w = TAU * d, k = (kA + kB) / 2 + kP;
  const flow = 2 * (hx * im + hy * re); // population leaving rail A for rail B
  return [-flow - kA * a, flow - kB * b, w * im + hy * (a - b) - k * re, -w * re + hx * (a - b) - k * im];
}
// Follow the state for `span`, with the coupling on for the first `on` microseconds. Returns n + 1 evenly spaced samples.
function evolve({ start, g, d, ph = 0, TA, TB, Tp, on, span }, n = 600) {
  const kA = 1 / TA, kB = 1 / TB, kP = 1 / Tp, out = [];
  let r = START[start].slice();
  const walk = (dt, gg) => {
    const m = Math.max(1, Math.ceil(dt * (TAU * (2 * Math.abs(gg) + Math.abs(d)) + kA + kB + kP) / 0.04)), h = dt / m;
    const f = y => rate(y, gg, d, ph, kA, kB, kP), add = (y, k, s) => y.map((v, i) => v + k[i] * s);
    for (let i = 0; i < m; i++) {
      const k1 = f(r), k2 = f(add(r, k1, h / 2)), k3 = f(add(r, k2, h / 2)), k4 = f(add(r, k3, h));
      r = r.map((v, j) => v + h * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6);
    }
  };
  for (let i = 0; i <= n; i++) {
    out.push(r);
    if (i === n) break;
    const t0 = span * i / n, t1 = span * (i + 1) / n; // split a step that straddles the moment the coupling turns off
    if (on >= t1) walk(t1 - t0, g); else if (on <= t0) walk(t1 - t0, 0); else { walk(on - t0, g); walk(t1 - on, 0); }
  }
  return out;
}
// Direction on the Bloch sphere, given that the excitation is still there.
const bloch = ([a, b, re, im]) => { const s = a + b; return s < 1e-12 ? [0, 0, 0] : [2 * re / s, -2 * im / s, (a - b) / s]; };

// Wait for t, then check for a lost excitation. Averages over all starting states (the six axis states give the exact average).
function check({ t, TA, TB, Tp, miss, alarm }) {
  const eA = Math.exp(-t / TA), eB = Math.exp(-t / TB), eP = Math.exp(-t / Tp), here = (eA + eB) / 2, lost = 1 - here;
  let right = (eA + eB) / 6; // the two pole states
  right += (4 / 6) * (here / 2 + Math.sqrt(eA * eB) * eP / 2); // the four equator states
  const good = right * (1 - alarm), silent = (here - right) * (1 - alarm) + lost * miss;
  const T1 = 2 / (1 / TA + 1 / TB), e1 = Math.exp(-t / T1);
  const bare = 0.5 + (e1 + 2 * Math.sqrt(e1) * eP) / 6; // ordinary qubit: same average loss time, same dephasing, no check possible
  return { good, silent, caught: 1 - good - silent, lost, kept: good + silent, dual: silent / (good + silent), bare: 1 - bare };
}

// Coupled rails: energies of the two one-excitation states, their gap, and how strongly the gap follows a detuning.
const gap = (g, d) => Math.sqrt(4 * g * g + d * d);
const slope = (g, d) => d / gap(g, d);
// Slow frequency noise: each rail sits at a random offset (normal, standard deviation s MHz) that stays fixed during one run.
const bareT2 = s => Math.SQRT2 / (TAU * s);
function slowCoherence(g, d, s, t) {
  const S = s * Math.SQRT2, N = 1200, g0 = gap(g, d); let re = 0, im = 0, w = 0;
  for (let i = 0; i <= N; i++) { const u = -6 + 12 * i / N, p = Math.exp(-u * u / 2), f = TAU * t * (gap(g, d + S * u) - g0); re += p * Math.cos(f); im += p * Math.sin(f); w += p; }
  return Math.hypot(re, im) / w;
}
function coupledT2(g, d, s) { // time at which the average coherence first reaches 1/e
  const E = Math.exp(-1); let hi = bareT2(s) / 4;
  while (slowCoherence(g, d, s, hi) > E) hi *= 1.3;
  let lo = hi / 1.3;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; slowCoherence(g, d, s, m) > E ? lo = m : hi = m; }
  return lo;
}

// Repetition code on n qubits. Each one fails with probability p; a share R of failures is flagged, the rest are hidden flips.
// Drop the flagged ones, take a majority vote, and toss a coin on a tie.
function codeFails(n, p, R) {
  const e = p * R, q = p * (1 - R), ok = 1 - p, F = [1]; for (let i = 1; i <= n; i++) F[i] = F[i - 1] * i;
  let s = 0;
  for (let m = 0; m <= n; m++) for (let f = 0; f <= n - m; f++) {
    const c = n - m - f; if (f < c) continue;
    s += F[n] / (F[m] * F[f] * F[c]) * e ** m * q ** f * ok ** c * (f === c ? 0.5 : 1);
  }
  return s;
}
if (typeof module !== 'undefined') module.exports = { START, evolve, bloch, check, gap, slope, bareT2, slowCoherence, coupledT2, codeFails };
