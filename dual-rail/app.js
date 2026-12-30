{
const $ = id => document.getElementById(id), N = 600;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const QUIET = { d: 0, ph: 0, TA: 500, TB: 500, Tp: 500 };
const PRESETS = [
  ['Full swap', { ...QUIET, start: 'A', g: 1, on: 0.25, span: 1 }, 'Couple the rails for 0.25 µs and the photon moves completely from A to B. That is a NOT gate: 0 became 1.'],
  ['Half swap', { ...QUIET, start: 'A', g: 1, on: 0.125, span: 1 }, 'Stop halfway and the photon is in both rails at once. It works like a beam splitter, and it makes a superposition.'],
  ['Keep swapping', { ...QUIET, start: 'A', g: 1.5, on: 2, span: 2 }, 'Leave the coupling on and the photon sloshes back and forth. This is a Rabi oscillation.'],
  ['Turn the phase', { ...QUIET, start: 'plus', g: 1, on: 0, d: 1, span: 1 }, 'No coupling, but rail A has a slightly higher frequency. The odds stay 50/50 while the phase between the rails turns. This is a Z rotation.'],
  ['Rails out of tune', { ...QUIET, start: 'A', g: 1, d: 2, on: 2, span: 2 }, 'With the rails 2 MHz apart, only half the photon ever crosses. Set the detuning to 0 and watch the swap become complete.'],
  ['Lose the photon', { ...QUIET, start: 'A', g: 1, on: 4, span: 4, TA: 2, TB: 2 }, 'Both rails leak equally, so both fade. Look at the sphere: the point stays on the surface. The photon may go, but if it is still there, the qubit is undamaged.'],
  ['Lose the phase', { ...QUIET, start: 'plus', g: 1, on: 0, span: 4, Tp: 1.2 }, 'Nothing is lost and the odds stay 50/50, yet the rails drift out of step. The point sinks to the centre of the sphere. A photon check cannot see this error.'],
  ['One leaky rail', { ...QUIET, start: 'plus', g: 1, on: 0, span: 4, TA: 1.5, TB: 50 }, 'Only rail A leaks. If the photon is still there after a while, it was probably in B, so the point slides down. Finding no loss is also information.']];
const DEVICES = [
  ['Exaggerated', { t: 20, cA: 60, cB: 60, cP: 400, miss: 1, alarm: 1 }, 'A leaky pair, so you can see every kind of outcome.'],
  ['Cavity pair, 2023', { t: 5, cA: 500, cB: 500, cP: 1500, miss: 1, alarm: 0 }, 'Based on Chou and colleagues: about 0.2% loss per microsecond, phase errors six times rarer, and over 99% of losses caught. The false-alarm rate is set to 0 here, not taken from the paper.'],
  ['Transmon pair, 2024', { t: 1, cA: 25, cB: 25, cP: 543, miss: 1.5, alarm: 0.7 }, 'Based on Levine and colleagues: single transmons lose their excitation in 15 to 35 µs, and the pair keeps its phase for about 543 µs with one echo pulse.'],
  ['Uneven rails', { t: 20, cA: 15, cB: 200, cP: 400, miss: 1, alarm: 1 }, 'One rail is much worse. The check still catches losses, but the survivors are now tilted toward the good rail, and that is a hidden error.']];
const us = v => v >= 1000 ? (v / 1000).toFixed(v < 9950 ? 1 : 0) + ' ms' : v >= 10 ? v.toFixed(0) + ' µs' : v.toFixed(v >= 1 ? 1 : 2) + ' µs';
const pc = v => v >= 0.9995 ? '100%' : v >= 0.0995 ? (v * 100).toFixed(1) + '%' : v >= 0.00095 ? (v * 100).toFixed(2) + '%' : v < 5e-9 ? '0%' : (v * 100).toPrecision(2).replace(/e.*/, '') + (v < 1e-8 ? '' : '%');
const small = v => v >= 0.0001 ? pc(v) : v < 1e-15 ? 'under 10⁻¹⁵' : '1 in ' + (1 / v >= 1e12 ? (1 / v / 1e12).toPrecision(2) * 1 + ' trillion' : 1 / v >= 1e9 ? (1 / v / 1e9).toPrecision(2) * 1 + ' billion' : 1 / v >= 1e6 ? (1 / v / 1e6).toPrecision(2) * 1 + ' million' : (+(1 / v).toPrecision(2)).toLocaleString('en-US'));
const LOG = true, CTL = { // id: [label, min, max, step, text, box, logarithmic]
  g: ['Coupling g', 0.1, 3, 0.05, v => v.toFixed(2) + ' MHz', 'cE'],
  on: ['Coupling stays on for', 0, 4, 0.005, v => v.toFixed(3) + ' µs', 'cE'],
  d: ['Detuning, A minus B', -4, 4, 0.1, v => v.toFixed(1) + ' MHz', 'cE'],
  ph: ['Coupling phase', 0, 360, 15, v => v + '°', 'cE'],
  TA: ['Loss time of rail A', 0.5, 500, 0, us, 'cE', LOG], TB: ['Loss time of rail B', 0.5, 500, 0, us, 'cE', LOG],
  Tp: ['Phase memory', 0.5, 500, 0, us, 'cE', LOG],
  span: ['Time shown', 0.5, 8, 0.5, v => v.toFixed(1) + ' µs', 'cE'],
  t: ['Wait before the check', 0.1, 100, 0, us, 'cC', LOG],
  cA: ['Loss time of rail A', 5, 2000, 0, us, 'cC', LOG], cB: ['Loss time of rail B', 5, 2000, 0, us, 'cC', LOG],
  cP: ['Phase memory', 5, 5000, 0, us, 'cC', LOG],
  miss: ['Losses the check misses', 0, 20, 0.1, v => v.toFixed(1) + '%', 'cC'],
  alarm: ['False alarms', 0, 20, 0.1, v => v.toFixed(1) + '%', 'cC'],
  xg: ['Coupling g', 5, 150, 1, v => v + ' MHz', 'cX'],
  xd: ['Detuning you park at', -300, 300, 5, v => v + ' MHz', 'cX'],
  xs: ['Slow noise on each rail', 5, 500, 0, v => v.toFixed(0) + ' kHz', 'cX', LOG],
  n: ['Qubits in the code', 1, 15, 2, v => String(v), 'cR'],
  p: ['Chance one qubit fails', 0.1, 50, 0, v => v.toPrecision(2) * 1 + '%', 'cR', LOG],
  R: ['Share of failures that are flagged', 0, 100, 1, v => v + '%', 'cR']};
const S = { ...PRESETS[2][1], preset: 2, ...DEVICES[0][1], device: 0, xg: 90, xd: 0, xs: 50, n: 5, p: 5, R: 90 };
let path = [], at = N * 0.45, playing = !still, last = 0, dirty = true, C = {}, hoverX = null, hoverP = null, yaw = -0.62;
const col = v => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
const fit = c => { const r = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; };

// ---- controls ----
for (const [id, [name, lo, hi, st, , box, log]] of Object.entries(CTL)) {
  const l = document.createElement('label');
  l.innerHTML = `<span>${name}</span><output id="o-${id}"></output><input type="range" id="${id}" ${log ? 'min="0" max="1000" step="1"' : `min="${lo}" max="${hi}" step="${st}"`}>`;
  $(box).append(l);
  $(id).addEventListener('input', e => {
    S[id] = log ? lo * (hi / lo) ** (e.target.value / 1000) : +e.target.value;
    if (box === 'cE') { S.preset = -1; solve(); } if (box === 'cC') S.device = -1;
    sync(box);
  });
}
$('start').onchange = e => { S.start = e.target.value; S.preset = -1; solve(); sync('cE'); };
$('presets').innerHTML = PRESETS.map((p, i) => `<button data-i="${i}">${p[0]}</button>`).join('');
$('presets').onclick = e => { const i = e.target.dataset.i; if (i) { Object.assign(S, PRESETS[i][1], { preset: +i }); solve(); at = still ? N : 0; run(!still); sync('cE'); } };
$('devices').innerHTML = DEVICES.map((p, i) => `<button data-i="${i}">${p[0]}</button>`).join('');
$('devices').onclick = e => { const i = e.target.dataset.i; if (i) { Object.assign(S, DEVICES[i][1], { device: +i }); sync('cC'); } };
const run = v => { playing = v; $('play').textContent = v ? 'Pause' : 'Play'; dirty = true; };
$('play').onclick = () => { if (!playing && at >= N) at = 0; run(!playing); };
$('again').onclick = () => { at = 0; run(true); };
const pulse = q => { S.on = q / S.g; if (S.span < S.on) S.span = Math.min(8, Math.ceil(S.on * 2) / 2); S.preset = -1; solve(); at = still ? N : 0; run(!still); sync('cE'); };
$('half').onclick = () => pulse(1 / 8); $('full').onclick = () => pulse(1 / 4); $('off').onclick = () => pulse(0);
$('seek').oninput = e => { at = +e.target.value; run(false); };
$('rerun').onclick = () => crowd();

// ---- the two rails ----
const solve = () => { path = evolve({ ...S, ph: S.ph * Math.PI / 180 }, N); twist = turnsOf(path); dirty = true; };
// Each rail's own phase. Only the difference is physical, so a change is given to whichever rail holds less of the photon.
let twist = [];
const turnsOf = p => {
  const rel = r => Math.hypot(r[2], r[3]) < 1e-9 ? null : Math.atan2(-r[3], r[2]), out = [[0, rel(p[0]) || 0]]; let was = rel(p[0]);
  for (let i = 1; i < p.length; i++) {
    const now = rel(p[i]), last = out[i - 1], d = now === null ? 0 : was === null ? now - (last[1] - last[0]) : now - was, dp = Math.atan2(Math.sin(d), Math.cos(d));
    out.push(p[i][0] < p[i][1] ? [last[0] - dp, last[1]] : [last[0], last[1] + dp]); if (now !== null) was = now;
  }
  return out;
};
const hue = ([, , re, im]) => (Math.atan2(-im, re) * 180 / Math.PI + 385) % 360; // phase of rail B compared with rail A
const step = r => { const m = 2 * Math.sqrt(r[0] * r[1]); return m < 1e-6 ? 1 : Math.min(1, 2 * Math.hypot(r[2], r[3]) / m); }; // how well the rails keep step
const tint = r => { const both = Math.min(1, 4 * Math.sqrt(r[0] * r[1]) / (r[0] + r[1] + 1e-9)); return `oklch(0.8 ${(0.15 * step(r) * both + 0.01).toFixed(3)} ${hue(r).toFixed(0)})`; };
function drawRails() {
  const [g, W, H] = fit($('rails')), L = Math.max(W * 0.04, 16, (W - 1240) / 2), Rr = L, X = i => L + 26 + (W - L - Rr - 26) * i / N;
  const top = W < 700 ? 0.42 : 0.4, ya = H * top, yb = H * 0.76, big = H * 0.125, k = Math.round(at), on = Math.min(1, S.on / S.span);
  if (on > 0 && S.g > 0) { // coupling links while it is on
    g.strokeStyle = C.blue; g.lineWidth = 1; g.globalAlpha = 0.28;
    const n = Math.max(2, Math.round(on * 60));
    for (let j = 0; j <= n; j++) { const x = X(N * on * j / n); g.beginPath(); g.moveTo(x, ya + 6); g.lineTo(x, yb - 6); g.stroke(); }
    g.globalAlpha = 1;
  }
  g.font = '14px "Instrument Sans",system-ui,sans-serif';
  [[ya, 0, 1], [yb, 1, -1]].forEach(([y, j, sgn]) => {
    g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(N), y); g.stroke();
    const turns = TAU * (X(N) - X(0)) / N / Math.max(24, W / 34);
    for (const pass of [0, 1]) for (let i = 0; i < N; i++) { // helix: back half first, then front half
      const r = path[i], a = i * turns + (still ? 0 : phase) + twist[i][j], z = Math.sin(a); if ((z > 0) !== !!pass) continue;
      const r2 = path[i + 1], R1 = Math.sqrt(r[j]) * big, R2 = Math.sqrt(r2[j]) * big, a2 = a + turns + twist[i + 1][j] - twist[i][j];
      if (R1 < 0.4 && R2 < 0.4) continue;
      const live = i < k; g.strokeStyle = tint(r); g.globalAlpha = (live ? (pass ? 1 : 0.45) : (pass ? 0.16 : 0.08)); g.lineWidth = live && pass ? 3 : 1.6;
      g.beginPath(); g.moveTo(X(i), y - Math.cos(a) * R1); g.lineTo(X(i + 1), y - Math.cos(a2) * R2); g.stroke();
    }
    for (const s of [1, -1]) { g.beginPath(); for (let i = 0; i <= k; i++) g.lineTo(X(i), y + s * Math.sqrt(path[i][j]) * big); g.strokeStyle = C.ink; g.globalAlpha = 0.35; g.lineWidth = 1; g.stroke(); }
    g.globalAlpha = 1;
    const r = path[k], R = Math.sqrt(r[j]) * big, x = X(k);
    const glow = g.createRadialGradient(x, y, 0, x, y, R * 1.5 + 1); glow.addColorStop(0, tint(r)); glow.addColorStop(1, 'transparent');
    g.globalAlpha = 0.55 * r[j]; g.fillStyle = glow; g.beginPath(); g.arc(x, y, R * 1.5 + 1, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = C.ink; g.font = '26px "Instrument Serif",Georgia,serif'; g.textAlign = 'left'; g.fillText(j ? 'B' : 'A', L, y + 8);
  });
  const x = X(k); g.strokeStyle = C.red; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, ya - big - 8); g.lineTo(x, yb + big + 8); g.stroke();
  g.fillStyle = C.mute; g.font = '14px "Instrument Sans",system-ui,sans-serif'; g.textAlign = 'left';
  if (on > 0.02) g.fillText(I18N.tr(on >= 1 ? 'coupling on' : 'on'), X(0) + 4, (ya + yb) / 2 + 4);
  if (on < 0.9) g.fillText(I18N.tr('coupling off'), X(N * on) + 14, (ya + yb) / 2 + 4);
}
function drawBall() {
  const [g, W, H] = fit($('ball')), R = Math.min(W, H) * 0.38, cx = W / 2, cy = H / 2, tilt = 0.32;
  const P = ([x, y, z]) => { const u = x * Math.cos(yaw) - y * Math.sin(yaw), v = x * Math.sin(yaw) + y * Math.cos(yaw); return [cx + R * v, cy - R * (z * Math.cos(tilt) - u * Math.sin(tilt)), u * Math.cos(tilt) + z * Math.sin(tilt)]; };
  const shade = g.createRadialGradient(cx - R * 0.3, cy - R * 0.4, 0, cx, cy, R); shade.addColorStop(0, 'rgba(255,255,255,.09)'); shade.addColorStop(1, 'rgba(255,255,255,.02)');
  g.fillStyle = shade; g.strokeStyle = C.line; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.stroke();
  for (const f of [t => [Math.cos(t), Math.sin(t), 0], t => [0, Math.sin(t), Math.cos(t)], t => [Math.sin(t), 0, Math.cos(t)]]) for (let i = 0; i < 72; i++) {
    const a = P(f(i / 72 * TAU)), b = P(f((i + 1) / 72 * TAU)); g.globalAlpha = a[2] > 0 ? 0.9 : 0.35; g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
  }
  const k = Math.round(at); g.lineWidth = 2.5; g.lineCap = 'round';
  for (let i = 0; i < k; i++) { const a = P(bloch(path[i])), b = P(bloch(path[i + 1])); g.globalAlpha = a[2] > 0 ? 0.95 : 0.4; g.strokeStyle = tint(path[i]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  g.globalAlpha = 1; const p = P(bloch(path[k])); g.strokeStyle = C.red; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[0], p[1]); g.stroke();
  g.fillStyle = C.red; g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.fill();
  g.font = '15px "Instrument Sans",system-ui,sans-serif'; g.fillStyle = C.mute; g.textAlign = 'center';
  for (const [v, t] of [[[0, 0, 1.17], 'A'], [[0, 0, -1.2], 'B'], [[1.22, 0, 0], '+'], [[0, 1.17, 0], '+i']]) { const q = P(v); g.fillText(t, q[0], q[1] + 5); }
}
let phase = 0;
function numbers() {
  const r = path[Math.round(at)];
  $('nA').textContent = pc(r[0]); $('nB').textContent = pc(r[1]); $('nL').textContent = pc(Math.max(0, 1 - r[0] - r[1]));
  $('seek').value = at; $('o-seek').textContent = (S.span * at / N).toFixed(2) + ' µs';
}

// ---- 400 qubits ----
let E = {};
function crowd() {
  const roll = (id, bad, caught) => {
    const [g, W, H] = fit($(id)), cols = 25, w = W / cols, rad = Math.min(w, H / 16) * 0.32; let nb = 0, nc = 0;
    for (let i = 0; i < 400; i++) {
      const u = Math.random(), x = (i % cols + 0.5) * w, y = (Math.floor(i / cols) + 0.5) * H / 16;
      g.beginPath();
      if (u < bad) { nb++; g.fillStyle = C.red; g.arc(x, y, rad * 1.35, 0, 7); g.fill(); }
      else if (u < bad + caught) { nc++; g.strokeStyle = C.blue; g.lineWidth = 1.5; g.arc(x, y, rad, 0, 7); g.stroke(); }
      else { g.fillStyle = C.ink; g.globalAlpha = 0.75; g.arc(x, y, rad * 0.8, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
    return [nb, nc];
  };
  const [b1] = roll('dots1', E.bare, 0), [b2, c2] = roll('dots2', E.silent, E.caught);
  $('bill').textContent = `This run: ${b1} of 400 ordinary qubits went wrong unnoticed. Of the dual-rail ones, ${c2} were caught and thrown out, and ${b2 || 'none'} went wrong unnoticed. On average the price is ${pc(E.caught)} of runs discarded.`;
}

// ---- charts ----
const line = (pts, c, w = 2.5, extra = '') => `<path d="M${pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="var(${c})" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
const tag = (x, y, t, a = 'start', c = '') => `<text ${c} x="${x}" y="${y}" text-anchor="${a}" stroke="var(--bg)" stroke-width="5" paint-order="stroke">${t}</text>`;
function chartX() {
  const el = $('cross'), W = el.clientWidth, H = 340, L = 8, M = 300, top = 178, x = d => L + (d + M) / (2 * M) * (W - 2 * L), y = e => (H - 34) / 2 - e / top * (H - 50) / 2;
  const D = Array.from({ length: 201 }, (_, i) => -M + 3 * i), sd = S.xs / 1000 * Math.SQRT2, wob = Math.max(1.5, sd * 2 / (2 * M) * W);
  let s = `<rect x="${x(S.xd) - wob / 2}" y="8" width="${wob}" height="${H - 42}" fill="var(--red)" opacity=".3"/>`;
  s += `<line x1="${L}" x2="${W - L}" y1="${H - 34}" y2="${H - 34}" stroke="var(--line)"/>`;
  for (const d of [-300, -150, 0, 150, 300]) s += `<text x="${x(d)}" y="${H - 20}" text-anchor="${d === -300 ? 'start' : d === 300 ? 'end' : 'middle'}">${d}</text>`;
  s += `<text x="${W / 2}" y="${H - 4}" text-anchor="middle">detuning between the rails, MHz</text>`;
  s += line([[x(-M), y(-M / 2)], [x(M), y(M / 2)]], '--mute', 1.5, 'stroke-dasharray="5 5"') + line([[x(-M), y(M / 2)], [x(M), y(-M / 2)]], '--mute', 1.5, 'stroke-dasharray="5 5"');
  s += line(D.map(d => [x(d), y(gap(S.xg, d) / 2)]), '--blue') + line(D.map(d => [x(d), y(-gap(S.xg, d) / 2)]), '--blue');
  const q = hoverX ?? S.xd, G = gap(S.xg, q), px = x(q), end = px > W * 0.6;
  s += `<line x1="${px}" x2="${px}" y1="${y(G / 2)}" y2="${y(-G / 2)}" stroke="var(--red)" stroke-width="2"/><circle cx="${px}" cy="${y(G / 2)}" r="5" fill="var(--red)"/><circle cx="${px}" cy="${y(-G / 2)}" r="5" fill="var(--red)"/>`;
  s += tag(px + (end ? -12 : 12), y(0) + 5, `gap ${G.toFixed(1)} MHz`, end ? 'end' : 'start', 'class="ink"');
  el.innerHTML = s;
}
function chartC() {
  const el = $('code'), W = el.clientWidth, H = 340, L = 74, lo = -10, x = p => L + (Math.log10(p) + 3) / 2.7 * (W - L - 10), y = f => 12 + Math.max(lo, Math.log10(Math.max(f, 1e-99))) / lo * (H - 56);
  let s = ''; for (const [e, t] of [[0, '100%'], [-2, '1%'], [-4, '0.01%'], [-6, '1 in 10⁶'], [-8, '1 in 10⁸'], [-10, '1 in 10¹⁰']]) s += `<line x1="${L}" x2="${W}" y1="${y(10 ** e)}" y2="${y(10 ** e)}" stroke="var(--line)"/><text x="${L - 10}" y="${y(10 ** e) + 4}" text-anchor="end">${t}</text>`;
  for (const [p, t] of [[0.001, '0.1%'], [0.01, '1%'], [0.1, '10%'], [0.5, '50%']]) s += `<text x="${x(p)}" y="${H - 22}" text-anchor="${p === 0.5 ? 'end' : 'middle'}">${t}</text>`;
  s += `<text x="${(L + W) / 2}" y="${H - 5}" text-anchor="middle">chance one qubit fails</text>`;
  const ps = Array.from({ length: 90 }, (_, i) => 10 ** (-3 + 2.7 * i / 89)), keep = R => ps.map(p => [p, codeFails(S.n, p, R)]).filter(q => q[1] >= 1e-10).map(([p, f]) => [x(p), y(f)]);
  s += line(keep(0), '--ink', 2) + line(keep(1), '--blue', 2.5) + line(keep(S.R / 100), '--red', 3, S.R === 0 || S.R === 100 ? 'stroke-dasharray="8 6"' : '');
  const p = hoverP ?? S.p / 100, f = codeFails(S.n, p, S.R / 100);
  s += `<line x1="${x(p)}" x2="${x(p)}" y1="12" y2="${H - 44}" stroke="var(--red)" stroke-dasharray="3 4"/>`;
  for (const [R, c] of [[0, '--ink'], [1, '--blue'], [S.R / 100, '--red']]) { const v = codeFails(S.n, p, R); if (v >= 1e-10) s += `<circle cx="${x(p)}" cy="${y(v)}" r="5" fill="var(${c})" stroke="var(--bg)" stroke-width="2"/>`; }
  s += `<g class="lg">${[['--ink', 'all hidden'], ['--red', 'your mix'], ['--blue', 'all flagged']].map(([c, t], i) => `<circle cx="${W - 92}" cy="${H - 122 + i * 22}" r="5" fill="var(${c})"/>` + tag(W - 80, H - 117 + i * 22, t)).join('')}</g>`;
  el.innerHTML = s;
  $('fH').textContent = small(codeFails(S.n, p, 0)); $('fM').textContent = small(f); $('fE').textContent = small(codeFails(S.n, p, 1));
}
const track = (el, set, draw) => { el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); set(e.clientX - r.left, r.width); draw(); }); el.addEventListener('pointerleave', () => { set(null); draw(); }); };
track($('cross'), (x, w) => { hoverX = x === null || x === undefined ? null : Math.max(-300, Math.min(300, (x - 8) / (w - 16) * 600 - 300)); }, chartX);
track($('code'), (x, w) => { hoverP = x === null || x === undefined ? null : 10 ** Math.max(-3, Math.min(Math.log10(0.5), (x - 74) / (w - 84) * 2.7 - 3)); }, chartC);

function sync(box) {
  for (const [id, [, lo, hi, , text, b, log]] of Object.entries(CTL)) if (!box || b === box) { $(id).value = log ? 1000 * Math.log(S[id] / lo) / Math.log(hi / lo) : S[id]; $('o-' + id).textContent = text(S[id]); }
  if (!box || box === 'cE') {
    $('start').value = S.start; [...$('presets').children].forEach((b, i) => b.setAttribute('aria-pressed', i === S.preset));
    const top = 4 * S.g * S.g / (4 * S.g * S.g + S.d * S.d);
    $('note').textContent = S.preset >= 0 ? PRESETS[S.preset][2] : S.on === 0 ? 'Your own setup, with no coupling. The odds cannot move between rails. Only phase, loss and noise act.' : `Your own setup. At these settings a full swap takes ${(1 / (4 * S.g)).toFixed(3)} µs when the rails are in tune.${S.d ? ` Out of tune by ${Math.abs(S.d).toFixed(1)} MHz, at most ${pc(top)} of a photon starting in one rail can cross.` : ''}`;
  }
  if (!box || box === 'cC') {
    [...$('devices').children].forEach((b, i) => b.setAttribute('aria-pressed', i === S.device));
    $('devnote').textContent = S.device >= 0 ? DEVICES[S.device][2] : 'Your own device.';
    E = check({ t: S.t, TA: S.cA, TB: S.cB, Tp: S.cP, miss: S.miss / 100, alarm: S.alarm / 100 });
    $('eBare').textContent = pc(E.bare); $('eDual').textContent = pc(E.dual); crowd();
  }
  if (!box || box === 'cX') { const s = S.xs / 1000; $('t2a').textContent = us(bareT2(s)); $('t2b').textContent = us(coupledT2(S.xg, S.xd, s)); $('slope').textContent = Math.abs(slope(S.xg, S.xd)).toFixed(2); chartX(); }
  if (!box || box === 'cR') chartC();
  dirty = true;
}
const CELLS = [
 [
  "Build the rails",
  "Each rail can hold 0 or 1 photon, so it is a list of two numbers. `np.kron` glues the two rails into one list of four. The operator `a` removes a photon from rail A, and `b` removes one from rail B. In QuTiP, a common quantum library, the same steps are `destroy(2)` and `tensor`.",
  "import numpy as np\nfrom scipy.linalg import expm\n\nzero, one = np.array([1, 0]), np.array([0, 1])\nlower = np.array([[0, 1], [0, 0]])      # turns 1 photon into 0\nI = np.eye(2)\n\na = np.kron(lower, I)                   # acts on rail A only\nb = np.kron(I, lower)                   # acts on rail B only\nA, B = np.kron(one, zero), np.kron(zero, one)\nlost = np.kron(zero, zero)\nprint(\"photon in A:\", A)\nprint(\"photon in B:\", B)",
  "photon in A: [0 0 1 0]\nphoton in B: [0 1 0 0]"
 ],
 [
  "Write the energy",
  "`H` is the Hamiltonian, the rule for how the state changes. The term `a.T @ b` moves a photon from B to A, and `b.T @ a` moves it back. The `@` sign means matrix multiplication. The factor 2π turns MHz into radians per microsecond.",
  "g, detuning = 1.0, 0.0                  # MHz\nnA, nB = a.T @ a, b.T @ b               # count the photons in each rail\n\nH = 2*np.pi * (detuning/2 * (nA - nB) + g * (a.T @ b + b.T @ a))\nprint(np.round(H, 2))",
  "[[0.   0.   0.   0.  ]\n [0.   0.   6.28 0.  ]\n [0.   6.28 0.   0.  ]\n [0.   0.   0.   0.  ]]"
 ],
 [
  "Swap the photon",
  "`expm(-1j*H*t)` is the exact solution of the Schrödinger equation for a constant `H`. Python writes the imaginary unit as `1j`. Squaring the size of each amplitude gives a probability.",
  "for t in [0, 1/(8*g), 1/(4*g)]:\n    psi = expm(-1j*H*t) @ A\n    pA, pB = abs(A @ psi)**2, abs(B @ psi)**2\n    print(f\"t = {t:.3f} us   in A: {pA:.2f}   in B: {pB:.2f}\")",
  "t = 0.000 us   in A: 1.00   in B: 0.00\nt = 0.125 us   in A: 0.50   in B: 0.50\nt = 0.250 us   in A: 0.00   in B: 1.00"
 ],
 [
  "Let photons leak",
  "Loss needs a density matrix `rho`, because after a loss we no longer know the state exactly. Each entry of `jumps` is something the environment can do. This is the Lindblad equation, which QuTiP solves with `mesolve`. Here we take many small steps instead.",
  "T1 = 20.0                               # microseconds\njumps = [a/np.sqrt(T1), b/np.sqrt(T1)]\n\ndef change(rho):\n    out = -1j*(H @ rho - rho @ H)\n    for c in jumps:\n        cd = c.conj().T\n        out = out + c @ rho @ cd - (cd @ c @ rho + rho @ cd @ c)/2\n    return out\n\ndef wait(rho, t, steps=4000):\n    dt = t/steps\n    for _ in range(steps):              # midpoint method\n        rho = rho + dt*change(rho + dt/2*change(rho))\n    return rho\n\nplus = (A + B)/np.sqrt(2)               # photon in both rails, in step\nrho = wait(np.outer(plus, plus).astype(complex), t=5.0)\nprint(\"chance the photon is lost:\", round((lost @ rho @ lost).real, 3))",
  "chance the photon is lost: 0.221"
 ],
 [
  "Check, then keep the good ones",
  "`P` projects onto \"exactly one photon\". Keeping only the runs that pass the check, then dividing by their share, gives the state of the survivors. The fidelity is 1 when the qubit is exactly where it should be.",
  "P = np.outer(A, A) + np.outer(B, B)     # asks \"one photon?\", not \"which rail?\"\nkept = np.trace(P @ rho @ P).real\nsurvivors = P @ rho @ P / kept\n\nprint(\"share of runs kept:      \", round(kept, 3))\nprint(\"fidelity without a check:\", round((plus @ rho @ plus).real, 3))\nprint(\"fidelity after the check:\", round((plus @ survivors @ plus).real, 3))",
  "share of runs kept:       0.779\nfidelity without a check: 0.779\nfidelity after the check: 1.0"
 ]
];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
$('cells').innerHTML = CELLS.map(([t, x, c, o]) => `<div class="cell"><div><h3>${t}</h3><p>${esc(x).replace(/`([^`]+)`/g, '<code>$1</code>')}</p></div><div><pre><code>${esc(c)}</code></pre><p class="mute">Prints</p><pre><code>${esc(o)}</code></pre></div></div>`).join('');
$('quiz').innerHTML = [
  ['Why does losing a photon not look like a logical 0?', 'Because 0 is "photon in A", not "no photon". Loss takes the qubit to a third state, both rails empty, which neither 0 nor 1 uses.'],
  ['Which error does a photon check never catch?', 'A phase error. The photon is still there, so the check says all is well. This is why designs work hard to make phase errors rare.'],
  ['You want a NOT gate with g = 2 MHz. How long do you leave the coupling on?', 'A full swap takes 1/(4g), so 0.125 µs. Set it near the top of the page and press Full swap to confirm.'],
  ['Why must a check not reveal which rail holds the photon?', 'Learning the rail is a measurement of the qubit. It would turn "both at once" into one or the other.'],
  ['Why do unequal loss times cause a hidden error?', 'If one rail leaks faster, a photon that survives was more likely in the better rail. The odds shift even though the check says all is well.'],
  ['What stops the energies crossing when the rails are coupled?', 'The coupling mixes them. The two states become the sum and the difference of A and B, and they stay at least 2g apart.']
].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');

let dragX = null; // drag the sphere to turn it
$('ball').style.touchAction = 'pan-y'; $('ball').style.cursor = 'grab';
$('ball').addEventListener('pointerdown', e => { dragX = e.clientX; $('ball').setPointerCapture(e.pointerId); });
$('ball').addEventListener('pointermove', e => { if (dragX !== null) { yaw -= (e.clientX - dragX) * 0.01; dragX = e.clientX; dirty = true; } });
for (const n of ['pointerup', 'pointercancel']) $('ball').addEventListener(n, () => { dragX = null; });

function loop(now) {
  const dt = Math.min(50, now - last); last = now;
  if (playing && !document.hidden) { at = Math.min(N, at + dt * N / 9000); phase -= dt * 0.002; if (at >= N) run(false); dirty = true; }
  if (dirty) { drawRails(); drawBall(); numbers(); dirty = false; }
  requestAnimationFrame(loop);
}
const colours = () => { C = { ink: col('--ink'), mute: col('--mute'), line: col('--line'), blue: col('--blue'), red: col('--red') }; };
const redraw = () => { colours(); chartX(); chartC(); crowd(); dirty = true; };
colours(); solve(); run(playing); sync(); let wide = 0;
new ResizeObserver(() => { if (document.body.clientWidth !== wide) { wide = document.body.clientWidth; redraw(); } }).observe(document.body);
document.fonts?.ready.then(() => { dirty = true; }); addEventListener('langchange', () => { dirty = true; });
requestAnimationFrame(loop);
}
