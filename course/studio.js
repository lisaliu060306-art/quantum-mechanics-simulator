'use strict';
// The design studio: a starting design, the targets it is judged against, and the drawing of the chip (all lengths in micrometres).
const START_DESIGN = { CA: 70, CB: 70, Cc: 1.5, RA: 7, RB: 7.4, fr: 6.6, GA: 5, GB: 3.5, Qc: 3000, Qi: 2e6 };
const GOOD_DESIGN = { CA: 80, CB: 80, Cc: 3, RA: 8.5, RB: 8.5, fr: 7.2, GA: 4, GB: 4, Qc: 10000, Qi: 3e6 };
const KNOBS = [ // id, label, min, max, step, text
  ['RA', 'Rail A junction', 5, 14, 0.05, v => v.toFixed(2) + ' kΩ'], ['RB', 'Rail B junction', 5, 14, 0.05, v => v.toFixed(2) + ' kΩ'],
  ['CA', 'Rail A capacitor to ground', 40, 140, 1, v => v + ' fF'], ['CB', 'Rail B capacitor to ground', 40, 140, 1, v => v + ' fF'],
  ['Cc', 'Capacitor between the rails', 0.2, 6, 0.1, v => v.toFixed(1) + ' fF'],
  ['GA', 'Rail A to resonator', 0.5, 10, 0.1, v => v.toFixed(1) + ' fF'], ['GB', 'Rail B to resonator', 0.5, 10, 0.1, v => v.toFixed(1) + ' fF'],
  ['fr', 'Resonator frequency', 5.5, 8.5, 0.05, v => v.toFixed(2) + ' GHz'], ['Qc', 'Resonator coupling Q', 1000, 20000, 250, v => v.toLocaleString('en-US')],
  ['Qi', 'Material quality', 5e5, 6e6, 1e5, v => (v / 1e6).toFixed(1) + ' million']];
const mhz = v => (v * 1000).toFixed(Math.abs(v) < 0.01 ? 2 : 0) + ' MHz';
// Each target: name, value now, whether it passes, what to aim for, what to change, class to reread
function judge(p, d) {
  const sh = Math.max(Math.abs(d.shiftL), Math.abs(d.shiftH)) / d.kappa, mis = Math.abs(d.shiftL - d.shiftH) / d.kappa, lo = Math.min(d.rA, d.rB), hi = Math.max(d.rA, d.rB), ring = 5 / (2 * PI * d.kappa) / 1000;
  return [
    ['Safe from stray charge', `EJ/EC ${lo.toFixed(0)} to ${hi.toFixed(0)}`, lo >= 50 && hi <= 110, '50 to 110', 'More capacitance or less junction resistance raises the ratio.', 7],
    ['Rails in a usable band', `${d.fa.toFixed(2)} and ${d.fb.toFixed(2)} GHz`, Math.min(d.fa, d.fb) >= 4 && Math.max(d.fa, d.fb) <= 6, '4 to 6 GHz', 'More resistance or more capacitance lowers the frequency.', 7],
    ['Rails in tune', `${mhz(Math.abs(d.det))} apart`, Math.abs(d.slope) <= 0.1, 'under a tenth of the gap', 'Match the two junctions and the two capacitors. Remember that the resonator capacitors count too.', 9],
    ['Gap between qubit states', mhz(d.split), d.split >= 0.12 && d.split <= 0.25, '120 to 250 MHz', 'Change the capacitor between the rails.', 9],
    ['Room below the third level', mhz(Math.max(d.aa, d.ab)), Math.min(-d.aa, -d.ab) >= 0.2, 'at least 200 MHz of anharmonicity', 'Use less capacitance.', 7],
    ['Loss is easy to see', `shift is ${sh.toFixed(2)} of the linewidth`, sh >= 0.5 && sh <= 3, '0.5 to 3', 'Raise the coupling Q for a narrower line, or move the resonator closer.', 11],
    ['Check stays blind to the qubit', `mismatch ${(mis * 100).toFixed(1)}% of the linewidth`, mis <= 0.03, 'under 3%', 'Give both rails the same capacitor to the resonator, and tune the rails together.', 14],
    ['Check is quick', `${ring.toFixed(2)} µs for five ring-down times`, ring <= 1.5, 'under 1.5 µs', 'Lower the coupling Q.', 11],
    ['Excitation lasts', `${Math.min(d.TL, d.TH).toFixed(0)} µs in the worse state`, Math.min(d.TL, d.TH) >= 30, 'at least 30 µs', 'Move the resonator further away, raise the coupling Q, or use better material.', 12]];
}
// Path of the quarter-wave resonator: a stem under the pair, then `rows` folds. Returns corner points and the true length with rounded corners.
function meander(mm, rows = 4, d = 120, r = 50, lead = 150) {
  const L = mm * 1000, corners = 1 + 2 * rows, cut = (2 - PI / 2) * r, W = (L - lead - rows * d + corners * cut) / (rows + 0.5), p = [[0, 0], [0, -lead], [-W / 2, -lead]];
  let x = -W / 2, y = -lead; for (let i = 0; i < rows; i++) { y -= d; p.push([x, y]); x = -x; p.push([x, y]); }
  const len = p.slice(1).reduce((s, q, i) => s + Math.abs(q[0] - p[i][0]) + Math.abs(q[1] - p[i][1]), 0) - corners * cut;
  return { p, W, len, r, low: y };
}
function roundPath(p, r) {
  let s = `M${p[0]}`; for (let i = 1; i < p.length - 1; i++) { const u = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [b[0] + (a[0] - b[0]) * r / l, b[1] + (a[1] - b[1]) * r / l]; }, a = u(p[i - 1], p[i]), b = u(p[i + 1], p[i]), c = (p[i][0] - p[i - 1][0]) * (p[i + 1][1] - p[i][1]) - (p[i][1] - p[i - 1][1]) * (p[i + 1][0] - p[i][0]) > 0 ? 1 : 0; s += `L${a}A${r} ${r} 0 0 ${c} ${b}`; }
  return s + `L${p.at(-1)}`;
}
function chipSvg(p, len, labels = true) {
  const m = meander(len), flip = m.p.map(([x, y]) => [x, -y]), wA = 120 + 1.6 * p.CA, wB = 120 + 1.6 * p.CB, gap = Math.max(8, 60 / Math.sqrt(p.Cc)), h = 110, top = -250, feed = -m.low + 60, edge = 900, xl = -gap / 2 - wA, xr = gap / 2;
  const metal = 'var(--metal)', etch = 'var(--etch)', wire = (d, w, s) => `<path d="${d}" fill="none" stroke="${etch}" stroke-width="${w + 2 * s}"/><path d="${d}" fill="none" stroke="${metal}" stroke-width="${w}"/>`;
  const isle = (x, w, g) => `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="8" fill="${metal}"/><rect x="${x + w / 2 - 5}" y="${top - 38}" width="10" height="38" fill="${metal}"/><path d="M${x + w / 2 - 13} ${top - 45}l26 14m0-14l-26 14" stroke="var(--red)" stroke-width="7"/><rect x="${x + w / 2 - 60}" y="${top + h + 34 - 3 * g}" width="120" height="16" fill="${metal}" opacity="0"/>`;
  const armA = xl + 30, armB = xr + wB - 30, bar = top + h + 34;
  const t = (x, y, s, a = 'start') => `<text x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;
  return `<svg class="chip" viewBox="${-edge} -460 ${2 * edge} ${feed + 640}" role="img" aria-label="Chip layout: two islands, a folded resonator and a feed line">
<rect x="${-edge}" y="-460" width="${2 * edge}" height="${feed + 640}" rx="26" fill="${metal}"/>
<rect x="${xl - 50}" y="${top - 45}" width="${wA + wB + gap + 100}" height="${h + 45 + 110}" rx="16" fill="${etch}"/>
${isle(xl, wA, p.GA)}${isle(xr, wB, p.GB)}
${wire(roundPath([[0, top + h + 42], ...flip.slice(1)], m.r), 10, 6)}
<rect x="${armA}" y="${bar}" width="${armB - armA}" height="16" fill="${metal}"/>
${wire(`M${-edge + 150} ${feed}H${edge - 150}`, 10, 6)}
${[-1, 1].map(k => `<path d="M${k * (edge - 40)} ${feed - 75}H${k * (edge - 130)}L${k * (edge - 210)} ${feed - 11}V${feed + 11}L${k * (edge - 130)} ${feed + 75}H${k * (edge - 40)}Z" fill="${etch}"/><path d="M${k * (edge - 65)} ${feed - 42}H${k * (edge - 130)}L${k * (edge - 215)} ${feed - 5}V${feed + 5}L${k * (edge - 130)} ${feed + 42}H${k * (edge - 65)}Z" fill="${metal}"/>`).join('')}
${labels ? t(xl - 70, top + 60, 'Rail A', 'end') + t(xr + wB + 70, top + 60, 'Rail B') + t(xr + wB + 70, top - 45, 'Junctions in red') + t(-m.W / 2 - 40, 330, 'Resonator', 'end') + t(0, feed + 78, 'Feed line', 'middle') : ''}</svg>`;
}
if (typeof module !== 'undefined') module.exports = { START_DESIGN, GOOD_DESIGN, judge, meander };
