{
const $ = id => document.getElementById(id);
const LASERS = [{ id: 'violet', nm: 405, css: '--v' }, { id: 'green', nm: 532, css: '--g' }, { id: 'red', nm: 635, css: '--r' }];
const BASE = { pm: 'bk7', lm: 'bk7', gm: 'air', pn: 1.5, ln: 1.5, gn: 1.2, shape: 'dome', deg: 60, d: 120, g0: 0, bw: 1, pol: 'u', lam: 635 };
const SETUPS = [
  ['Everyday lens', { ...BASE, R: 51.7, data: '' }, 'A 100 mm focal length lens resting on a glass prism. Change anything below to build your own.'],
  ['Strong lens', { ...BASE, R: 10, data: '' }, 'A tightly curved lens lifts away quickly, so the dark spot shrinks and less light crosses.'],
  ['Nearly flat lens', { ...BASE, R: 1000, data: '' }, 'A long focal length keeps the gap thin over a wide area. The spot grows and far more light crosses.'],
  ['Two flat faces', { ...BASE, shape: 'flat', R: 51.7, g0: 200, data: '' }, 'A second flat piece gives one uniform gap: the textbook barrier. Every part of the beam sees the same thickness.'],
  ['Water in the gap', { ...BASE, gm: 'water', deg: 65, R: 51.7, data: '' }, 'Water sits closer to glass in index than air does, so the barrier is lower and the wave reaches further.'],
  ['Capstone experiment', { ...BASE, R: 34.6, data: '405, 2.2\n532, 6.9\n635, 1.6' }, 'A Physics 5CL experiment with three lasers. The reflected readings (3,822 to 3,857 counts) sat near the sensor ceiling for every laser. To fit this model, they would have needed to be about 8,400 for red, 46,000 for green and 19,000 for violet, if every transmitted count was tunneled light.']];
const PRESETS = [
  ['Thin wall', { kind: 'single', E: 2.2, V: 3, w: 0.25, sigma: 1 }, 'The electron has 2.2 eV and the wall is 3 eV high. A ball would always bounce. This wave splits, and about a quarter of it gets through.'],
  ['Double the width', { kind: 'single', E: 2.2, V: 3, w: 0.5, sigma: 1 }, 'Same wall, twice as thick. Before it finishes, guess: does half as much get through, or much less?'],
  ['Over the top', { kind: 'single', E: 4, V: 3, w: 0.5, sigma: 1 }, 'Now the electron has more energy than the wall. Some of the wave can still reflect, which no ball would do.'],
  ['Two walls', { kind: 'double', E: 0.5, V: 3, w: 0.12, sigma: 2 }, 'Two walls pass about 61% of this packet, while one of them alone passes 30%. At the right energy the wave builds up between them and leaks out the far side. Look for the peak in the chart.'],
  ['Drop instead of wall', { kind: 'single', E: 1, V: -6, w: 0.3, sigma: 1 }, 'The wall is now a pit. Classically the electron would speed up and pass every time, yet part of the wave reflects.']];
const CTL = { // id: [label, min, max, step, text, box]
  E: ['Electron energy', 0.5, 10, 0.05, v => v.toFixed(2) + ' eV', 'cE'],
  V: ['Barrier height', -10, 10, 0.1, v => v.toFixed(1) + ' eV', 'cE'],
  w: ['Wall width', 0.1, 1.5, 0.01, v => v.toFixed(2) + ' nm', 'cE'],
  sigma: ['Packet length', 0.6, 2, 0.1, v => v.toFixed(1) + ' nm', 'cE'],
  speed: ['Playback speed', 0.25, 3, 0.25, v => v + '×', 'cE'],
  lam: ['Wavelength', 380, 700, 1, v => v + ' nm', 'cG'],
  deg: ['Angle inside the prism', 20, 85, 0.5, v => v.toFixed(1) + '°', 'cG'],
  d: ['Gap here', 0, 800, 5, v => v + ' nm', 'cG'],
  g0: ['Gap at the closest point', 0, 1500, 10, v => v + ' nm', 'cB'],
  bw: ['Beam radius', 0.2, 3, 0.05, v => v.toFixed(2) + ' mm', 'cB'],
  pn: ['Prism index', 1.2, 2.6, 0.01, v => v.toFixed(2), 'x-pm'],
  gn: ['Gap index', 1, 2, 0.01, v => v.toFixed(2), 'x-gm'],
  ln: ['Lens index', 1.2, 2.6, 0.01, v => v.toFixed(2), 'x-lm']};
const S = { ...PRESETS[0][1], speed: 1, ...SETUPS[0][1], setup: 0, view: 3, yaw: 0.3, preset: 0 };
const tr = I18N.tr; // for text drawn on a canvas
const index = (m, n) => m === 'own' ? () => n : m === 'air' ? () => 1 : m === 'water' ? () => 1.333 : GLASS[m][1];
let O; const optics = () => { O = { prism: index(S.pm, S.pn), gap: index(S.gm, S.gn), lens: index(S.lm, S.ln) }; };
const power = () => index(S.lm, S.ln)(587.6) - 1; // a plano-convex lens in air: f = R / (n - 1)
const readData = () => S.data.split('\n').map(l => l.split(/[,;\s]+/).map(parseFloat)).filter(([a, b]) => a >= 300 && a <= 1100 && b > 0 && b < 1e4).map(([nm, p]) => ({ nm, ratio: p / 100 })).slice(0, 12);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const col = v => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
const rgb = v => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = col(v); c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); };
let C = {}, phase = [];
const colours = () => {
  C = { ink: col('--ink'), mute: col('--mute'), line: col('--line'), blue: col('--blue'), red: col('--red'), bg: rgb('--bg'), field: rgb('--field'), inkA: rgb('--ink') };
  const dark = C.bg[0] < 128;
  phase = Array.from({ length: 48 }, (_, i) => `oklch(${dark ? 0.78 : 0.58} 0.15 ${i * 7.5})`); // equal lightness all the way round
};
const pct = v => v >= 0.9995 ? '100%' : v >= 0.1 ? (v * 100).toFixed(1) + '%' : v >= 0.001 ? (v * 100).toFixed(2) + '%' : v < 1e-14 ? 'none' : (v * 100).toExponential(1).replace(/e-(\d+)/, ' × 10⁻$1').replace(/⁻(\d+)/, (_, n) => '⁻' + [...n].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')) + '%';
const fit = c => { const r = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; };

// ---- controls ----
const GL = Object.entries(GLASS).map(([k, g]) => [k, g[0]]);
const pick = (id, name, list) => `<label for="${id}">${name}<select id="${id}">${list.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}<option value="own">My own index</option></select></label><div id="x-${id}"></div>`;
$('mats').innerHTML = pick('pm', 'Prism', GL) + pick('gm', 'Gap filled with', [['air', 'Air'], ['water', 'Water']]);
$('lensmat').innerHTML = pick('lm', 'Lens glass', GL);
for (const id of ['pm', 'gm', 'lm']) $(id).onchange = e => { S[id] = e.target.value; S.setup = -1; sync(); };
for (const [id, [name, lo, hi, st, , box]] of Object.entries(CTL)) {
  const l = document.createElement('label');
  l.innerHTML = `<span>${name}</span><output id="o-${id}"></output><input type="range" id="${id}" min="${lo}" max="${hi}" step="${st}">`;
  $(box).append(l);
  $(id).addEventListener('input', e => { S[id] = +e.target.value; if ('E V w sigma'.split(' ').includes(id)) { S.preset = -1; restart(); } else if (id !== 'speed') S.setup = -1; sync(); });
}
$('pol').innerHTML = [['u', 'Unpolarized'], ['s', 's'], ['p', 'p']].map(([k, n]) => `<button id="pol-${k}" data-k="${k}">${n}</button>`).join('');
$('pol').onclick = e => { const k = e.target.dataset.k; if (k) { S.pol = k; S.setup = -1; sync(); } };
$('lasers').innerHTML = LASERS.map(l => `<button id="l-${l.id}" data-nm="${l.nm}">${l.id[0].toUpperCase() + l.id.slice(1)}</button>`).join('');
$('lasers').onclick = e => { if (e.target.dataset.nm) { S.lam = +e.target.dataset.nm; sync(); } };
$('presets').innerHTML = PRESETS.map((p, i) => `<button id="p-${i}" data-i="${i}">${p[0]}</button>`).join('');
$('presets').onclick = e => { const i = e.target.dataset.i; if (i) { Object.assign(S, PRESETS[i][1], { preset: +i }); restart(); sync(); } };
for (const k of ['single', 'double']) $(k).onclick = () => { S.kind = k; S.preset = -1; restart(); sync(); };
$('view3').onclick = () => { S.view = 3; sync(); }; $('view2').onclick = () => { S.view = 2; sync(); };
$('setups').innerHTML = SETUPS.map((p, i) => `<button id="s-${i}" data-i="${i}">${p[0]}</button>`).join('');
$('setups').onclick = e => { const i = e.target.dataset.i; if (i) { Object.assign(S, SETUPS[i][1], { setup: +i }); sync(); } };
const SHAPES = { dome: 'Dome', cyl: 'Cylinder', flat: 'Flat plate' };
$('shape').innerHTML = Object.entries(SHAPES).map(([k, n]) => `<button id="sh-${k}" data-k="${k}">${n}</button>`).join('');
$('shape').onclick = e => { const k = e.target.dataset.k; if (k) { S.shape = k; S.setup = -1; sync(); } };
const RMIN = 5, RMAX = 10000, setR = v => { if (v > 0) { S.R = Math.max(RMIN, Math.min(RMAX, v)); S.setup = -1; sync(); } };
$('Rs').oninput = e => setR(+(RMIN * (RMAX / RMIN) ** (e.target.value / 1000)).toPrecision(3)); // log slider
$('Rn').onchange = e => { setR(+e.target.value); sync(); };
$('fn').onchange = e => { setR(e.target.value * power()); sync(); };
$('data').oninput = e => { S.data = e.target.value; S.setup = -1; sync(); };
$('play').onclick = () => { if (pk.t >= pk.tEnd) restart(); else playing = !playing; label(); };
$('again').onclick = () => { restart(); };
$('one').onclick = () => measure(1); $('many').onclick = () => measure(100);
$('send').onclick = () => {
  if (S.deg <= critical(O, S.lam) + 0.3) { $('sendnote').textContent = 'Below the critical angle the gap is not a barrier. Raise the angle first.'; return; }
  if (Math.abs(O.prism(S.lam) - O.lens(S.lam)) > 1e-6) { $('sendnote').textContent = 'The match is exact only when prism and lens are the same glass. Pick the same glass for both first.'; return; }
  const V = 5, e = asElectron(O, S.lam, S.deg, S.d, V);
  if (e.w < 0.1 || e.w > 1.5) { $('sendnote').textContent = `That gap maps to a ${e.w.toFixed(2)} nm wall, outside the simulator's 0.1 to 1.5 nm range. Try a gap ${e.w < 0.1 ? 'above' : 'below'} this one.`; return; }
  Object.assign(S, { kind: 'single', V, E: e.E, w: e.w, sigma: 1.5, preset: -2 });
  restart(); sync(); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
};

// ---- electron ----
const pk = new Packet(); let playing = !still, dots = [], lastT = 0;
const label = () => { $('play').textContent = pk.t >= pk.tEnd ? 'Play again' : playing ? 'Pause' : 'Play'; };
function restart() { pk.reset(S); dots = []; playing = !still; if (still) while (pk.t < pk.tEnd * 0.8) pk.step(); tally(); label(); numbers(); }
function measure(n) { playing = false; label(); dirty = true; // looking stops the clock
  for (let i = 0; i < n; i++) dots.push([pk.sample(), Math.random()]); if (dots.length > 2000) dots = dots.slice(-2000); tally(); }
function tally() {
  const edge = pk.walls[pk.walls.length - 1][1], r = dots.filter(p => p[0] > edge).length;
  $('tally').textContent = dots.length ? `${dots.length} measurements, ${r} found past the barrier (${(100 * r / dots.length).toFixed(0)}%). Each dot is one electron found whole in one place, like one click of a photon counter. Every measurement here uses a fresh copy of the wave.` : 'Measure at any moment to stop the clock and see where the electron turns up. Drag the corkscrew to turn it.';
}
function numbers() { $('nNow').textContent = pct(pk.odds()[2]); }
function drawWave() {
  const [g, W, H] = fit($('wave')), span = W < 600 ? 8 : 12, three = S.view === 3;
  const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), amp = three ? H * 0.25 : H * 0.50, base = three ? H * 0.56 : H * 0.84;
  const sx = W / (2 * span) * (three ? 1.02 : 1), pit = 0.42;
  // x runs along the axis, a = real part (up), b = imaginary part (towards you)
  const P = three ? (x, a, b) => [W / 2 + x * sx * (0.6 + 0.4 * cy) + b * amp * sy, base - a * amp + b * amp * pit * cy] : (x, a) => [W / 2 + x * sx, base - a * amp];
  const poly = (pts, fill, stroke) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); } };
  const peak = 1 / Math.sqrt(Math.sqrt(2 * Math.PI) * S.sigma), top10 = Math.max(3, Math.abs(S.V), S.E) * 1.1, h = S.V / top10;
  const i0 = Math.max(0, Math.ceil((-span * 1.4 + pk.L / 2) / pk.dx)), i1 = Math.min(pk.n - 1, Math.floor((span * 1.4 + pk.L / 2) / pk.dx));
  let big = peak * 1.25; for (let i = i0; i <= i1; i++) big = Math.max(big, Math.hypot(pk.re[i], pk.im[i]) * 1.08); // shrink to fit when waves pile up
  const norm = 1 / big;
  g.font = '13px "Instrument Sans",system-ui,sans-serif';
  const wall = front => {
    for (const [a, b] of pk.walls) {
      if (three) {
        const t = S.V >= 0 ? -1 + 2 * Math.max(h, 0.02) * 1.0 : -1 + 0.02, D = 1, lo = -1;
        const face = z => [P(a, lo, z), P(b, lo, z), P(b, t, z), P(a, t, z)];
        g.globalAlpha = 0.16;
        if (!front) { poly(face(-D), C.blue); poly([P(b, lo, -D), P(b, lo, D), P(b, t, D), P(b, t, -D)], C.blue); }
        else { poly([P(a, lo, -D), P(a, lo, D), P(a, t, D), P(a, t, -D)], C.blue); poly([P(a, t, -D), P(a, t, D), P(b, t, D), P(b, t, -D)], C.blue); poly(face(D), C.blue); }
        g.globalAlpha = 0.7;
        if (front) { poly(face(D), null, C.blue); poly([P(a, t, -D), P(a, t, D), P(b, t, D), P(b, t, -D)], null, C.blue); } else poly(face(-D), null, C.blue);
        g.globalAlpha = 1;
      } else if (!front) { g.globalAlpha = 0.22; g.fillStyle = C.blue; const y = P(0, h)[1], x = P(a, 0)[0]; g.fillRect(x, Math.min(y, base), P(b, 0)[0] - x, Math.abs(y - base)); g.globalAlpha = 1; }
    }
  };
  if (three) { // floor with the probability drawn on it, then axis
    const far = 1.6; g.globalAlpha = 0.45; g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); // a floor grid, 1 nm squares along x
    for (let x = -span * 2; x <= span * 2; x++) { g.moveTo(...P(x, -1, -far)); g.lineTo(...P(x, -1, far)); }
    for (let z = -far; z <= far + 0.01; z += far / 3) { g.moveTo(...P(-span * 2, -1, z)); g.lineTo(...P(span * 2, -1, z)); }
    g.stroke(); g.globalAlpha = 1;
    const pts = [P(pk.x[i0], -1, 0)];
    for (let i = i0; i <= i1; i += 3) pts.push(P(pk.x[i], -1, -(pk.re[i] ** 2 + pk.im[i] ** 2) * norm * norm));
    pts.push(P(pk.x[i1], -1, 0)); g.globalAlpha = 0.34; poly(pts, C.red); g.globalAlpha = 1;
  }
  g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(...P(-span * 1.4, 0, 0)); g.lineTo(...P(span * 1.4, 0, 0)); g.stroke();
  wall(false);
  if (three) {
    // spokes from the axis to the curve make the turning complex number visible, then a soft glow, then the curve itself
    const hue = i => phase[Math.floor((Math.atan2(pk.im[i], pk.re[i]) / (2 * Math.PI) + 1) * 48) % 48], live = i => pk.re[i] ** 2 + pk.im[i] ** 2 > 1e-6 / norm ** 2 * 4, at = i => P(pk.x[i], pk.re[i] * norm, pk.im[i] * norm), J = 3;
    g.lineCap = 'round'; g.globalAlpha = 0.2;
    for (let i = i0; i + J <= i1; i += J) if (live(i)) { g.fillStyle = hue(i); g.beginPath(); g.moveTo(...P(pk.x[i], 0, 0)); g.lineTo(...at(i)); g.lineTo(...at(i + J)); g.lineTo(...P(pk.x[i + J], 0, 0)); g.fill(); }
    for (const [lw, al, st] of [[W < 600 ? 7 : 11, 0.09, J], [W < 600 ? 2 : 2.8, 1, 1]]) {
      g.lineWidth = lw; g.globalAlpha = al;
      for (let i = i0; i + st <= i1; i += st) if (live(i)) { g.strokeStyle = hue(i); g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(i + st)); g.stroke(); }
    }
    g.globalAlpha = 1;
  } else {
    const line = new Path2D(), cw = Math.max(1, pk.dx * sx + 0.6);
    for (let i = i0; i <= i1; i++) {
      const a = pk.re[i], b = pk.im[i], [x, y] = P(pk.x[i], (a * a + b * b) * norm * norm * 0.8);
      if (base - y > 0.3) { g.fillStyle = phase[Math.floor((Math.atan2(b, a) / (2 * Math.PI) + 1) * 48) % 48]; g.fillRect(x, y, cw, base - y); }
      i > i0 ? line.lineTo(x, y) : line.moveTo(x, y);
    }
    g.strokeStyle = C.ink; g.lineWidth = 1.5; g.stroke(line);
    const y = P(0, S.E / top10)[1]; g.setLineDash([5, 5]); g.strokeStyle = C.red; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]);
    g.fillStyle = C.red; g.textAlign = 'left'; g.fillText(tr(`electron energy ${S.E.toFixed(2)} eV`), Math.max(16, W * 0.04, (W - 1240) / 2), y - 6);
  }
  wall(true);
  if (dots.length) { g.fillStyle = C.red; g.globalAlpha = 0.75; for (const [x, u] of dots) { const [a, b] = three ? P(x, -1, 0.25 + u * 0.7) : [P(x, 0)[0], base + 8 + u * H * 0.07]; g.beginPath(); g.arc(a, b, dots.length > 1 ? 2.2 : 5, 0, 7); g.fill(); } g.globalAlpha = 1; }
  // labels
  g.fillStyle = C.blue; g.textAlign = 'center';
  const top = Math.min(P(0, h)[1], base) - 8, lx = three ? P(0, -1, 1)[0] : W / 2;
  g.fillText(tr(S.V >= 0 ? `barrier ${S.V.toFixed(1)} eV` : `pit ${S.V.toFixed(1)} eV`), lx, three ? P(0, -1, 1)[1] + 17 : Math.max(14, S.V < 0 ? base + 16 : top));
  g.fillStyle = C.mute; g.textAlign = 'right'; const gut = Math.max(16, W * 0.04, (W - 1240) / 2);
  g.fillText(tr(`${pk.t.toFixed(1)} fs, ${2 * span} nm across`), W - gut, H - 14);
  // phase wheel
  g.lineWidth = 5; g.lineCap = 'butt';
  phase.forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(gut + 13, H - 19, 11, -(i + 1.15) * Math.PI / 24, -i * Math.PI / 24); g.stroke(); });
  g.fillStyle = C.mute; g.textAlign = 'left'; g.fillText(tr(W < 600 ? 'phase' : 'colour = phase'), gut + 32, H - 14);
}
let drag = null;
$('wave').addEventListener('pointerdown', e => { drag = [e.clientX, S.yaw]; $('wave').setPointerCapture(e.pointerId); });
$('wave').addEventListener('pointermove', e => { if (drag) { S.yaw = Math.max(-1.2, Math.min(1.2, drag[1] + (e.clientX - drag[0]) / 250)); dirty = true; } });
for (const n of ['pointerup', 'pointercancel']) $('wave').addEventListener(n, () => { drag = null; });

// ---- log charts ----
const svgLine = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
const tick = e => e === 0 ? '100%' : e === -1 ? '10%' : e === -2 ? '1%' : e === -3 ? "0.1%" : e === -4 ? "0.01%" : pct(10 ** e).replace('1.0 × ', '');
function frame(W, H, L, lo, B = 40) { // horizontal grid for decades lo..0
  const y = v => 10 + (H - B - 10) * Math.min(1, Math.max(0, Math.log10(Math.max(v, 1e-300)) / lo)), step = lo < -8 ? 3 : lo < -4 ? 2 : 1; let s = '';
  for (let e = 0; e >= lo; e -= step) s += `<line x1="${L}" x2="${W - 8}" y1="${y(10 ** e)}" y2="${y(10 ** e)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(10 ** e) + 4}" text-anchor="end">${tick(e)}</text>`;
  return [y, s];
}
let hoverE = null;
function chartE() {
  const el = $('tE'), W = el.clientWidth, H = 270, L = 52, hi = 10.5;
  const E = Array.from({ length: 420 }, (_, i) => 0.05 + i / 419 * (hi - 0.05)), T = E.map(e => transmission(e, S.kind, S.V, S.w));
  const lo = Math.max(-14, Math.min(-2, Math.floor(Math.log10(transmission(Math.max(0.4, S.E * 0.6), S.kind, S.V, S.w)))));
  const [y, grid] = frame(W, H, L, lo), x = e => L + e / hi * (W - L - 8), sk = 1 / (2 * S.sigma), k = kOf(S.E);
  const a = x(Math.max(0, k - sk) ** 2 * H2M), b = x(Math.min(hi, (k + sk) ** 2 * H2M));
  let s = `<rect x="${a}" y="10" width="${b - a}" height="${H - 50}" fill="var(--red)" opacity=".13"/>` + grid;
  for (let e = 0; e <= 10; e += 2) s += `<text x="${x(e)}" y="${H - 20}" text-anchor="middle">${e}</text>`;
  s += `<text x="${(L + W) / 2}" y="${H - 3}" text-anchor="middle">electron energy, eV</text>`;
  if (S.V > 0 && S.V < 10.4) s += `<line x1="${x(S.V)}" x2="${x(S.V)}" y1="10" y2="${H - 40}" stroke="var(--blue)"/><text x="${x(S.V) + (S.V > 7 ? -6 : 6)}" y="${H - 48}" text-anchor="${S.V > 7 ? 'end' : 'start'}">top of the wall</text>`;
  if (S.kind === 'single' && S.V > 0) s += `<path d="${svgLine(E.filter(e => e < S.V).map(e => [x(e), y(Math.exp(-2 * Math.sqrt((S.V - e) / H2M) * S.w))]))}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-dasharray="5 5"/>`;
  s += `<path d="${svgLine(E.map((e, i) => [x(e), y(T[i])]))}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>`;
  const at = hoverE ?? S.E, t = transmission(at, S.kind, S.V, S.w), px = x(at), py = y(t), end = px > W * 0.55;
  s += `<line x1="${px}" x2="${px}" y1="10" y2="${H - 40}" stroke="var(--red)"/><circle cx="${px}" cy="${py}" r="6" fill="var(--red)" stroke="var(--bg)" stroke-width="2"/>`;
  s += `<text class="ink" x="${px + (end ? -10 : 10)}" y="${py > H - 90 ? py - 12 : py + 22}" text-anchor="${end ? 'end' : 'start'}" stroke="var(--bg)" stroke-width="4" paint-order="stroke">${at.toFixed(2)} eV: ${pct(t)}</text>`;
  el.innerHTML = s;
}
$('tE').addEventListener('pointermove', e => { const r = $('tE').getBoundingClientRect(); hoverE = Math.max(0.05, Math.min(10.5, (e.clientX - r.left - 52) / (r.width - 60) * 10.5)); chartE(); });
$('tE').addEventListener('pointerleave', () => { hoverE = null; chartE(); });

// ---- light ----
const css = nm => nm < 460 ? '--v' : nm < 580 ? '--g' : '--r', beamRGB = nm => rgb(css(nm));
let gapField = null, gapPhase = 0;
function buildGap() { // field along the normal: start in the lens and carry the wave back through the gap
  const { q, kx, k2, l2 } = gapWave(O, S.lam, S.deg), kap = Math.sqrt(Math.abs(k2)) || 1e-9, ql = Math.sqrt(Math.abs(l2)), d = S.d;
  const [pr, pi] = l2 > 0 ? [0, ql] : [-ql, 0];     // slope in the lens: a travelling wave, or a decaying one
  const inGap = z => { const u = d - z, c = k2 > 0 ? Math.cosh(kap * u) : Math.cos(kap * u), s = (k2 > 0 ? Math.sinh(kap * u) : Math.sin(kap * u)) / kap; return [c - s * pr, -s * pi, -k2 * s + c * pr, c * pi]; };
  const [fr, fi, gr, gi] = inGap(0), ar = (fr + gi / q) / 2, ai = (fi - gr / q) / 2, br = (fr - gi / q) / 2, bi = (fi + gr / q) / 2, m = ar * ar + ai * ai;
  const over = (r, i) => [(r * ar + i * ai) / m, (i * ar - r * ai) / m], B = over(br, bi);
  gapField = { kx, q, ql: l2 > 0 ? ql : 0, B, at: z => { if (z < 0) { const c = Math.cos(q * z), s = Math.sin(q * z); return [c + B[0] * c + B[1] * s, s + B[1] * c - B[0] * s]; } if (z < d) { const [a, b] = inGap(z); return over(a, b); } return l2 > 0 ? over(Math.cos(ql * (z - d)), Math.sin(ql * (z - d))) : over(Math.exp(-ql * (z - d)), 0); } };
}
const buf = document.createElement('canvas');
function drawGap() { // a narrow beam, averaged over time. Its strengths are the exact plane-wave ones; the soft edges only separate the three beams.
  const [g, W, H] = fit($('gap')), wide = 2000 + S.d, tall = wide * H / W, nx = 420, ny = Math.max(20, Math.round(nx * H / W)), z0 = -1000, { q, kx, ql, B } = gapField, k = Math.hypot(q, kx), half = tall * 0.24 * q / k + 60;
  buf.width = nx; buf.height = ny; const c = buf.getContext('2d'), im = c.createImageData(nx, ny), P = im.data, hue = beamRGB(S.lam), edge = u => Math.exp(-((u / half) ** 2)), bend = ql ? kx / ql : 0;
  const cols = Array.from({ length: nx }, (_, i) => { const z = z0 + (i + 0.5) / nx * wide, f = gapField.at(z); return { z, cs: Math.cos(q * z), sn: Math.sin(q * z), m: Math.hypot(f[0], f[1]) }; });
  for (let j = 0, o = 0; j < ny; j++) {
    const y = (0.5 - (j + 0.5) / ny) * tall;
    for (let i = 0; i < nx; i++, o += 4) {
      const { z, cs, sn, m } = cols[i]; let e;
      if (z < 0) { const u = edge((y * q - z * kx) / k), v = edge((y * q + z * kx) / k); e = Math.hypot(cs * u + (B[0] * cs + B[1] * sn) * v, sn * u + (B[1] * cs - B[0] * sn) * v); } else e = m * edge((y - Math.max(0, z - S.d) * bend) * q / k);
      const t = Math.min(1, e / 1.5), w = Math.max(0, e / 2 - 0.62) * 1.3; for (let n = 0; n < 3; n++) { const v = C.bg[n] + (hue[n] - C.bg[n]) * t; P[o + n] = v + (C.inkA[n] - v) * w; } P[o + 3] = 255;
    }
  }
  c.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(buf, 0, 0, W, H);
  const px = W / wide, out = Math.hypot(B[0], B[1]), thru = gapField.at(S.d), lines = [[[-q, -kx], [0, 0], 1], [[0, 0], [-q, kx], out]]; if (ql) lines.push([[0, 0], [ql, kx], Math.hypot(...thru), S.d]);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 2.5; // arrowheads that move along each beam
  lines.forEach(([p, r, amp, shift = 0]) => {
    const dz = r[0] - p[0], dy = r[1] - p[1], l = Math.hypot(dz, dy), ux = dz / l, uy = -dy / l, reach = Math.min(H / 2 / Math.max(0.01, Math.abs(uy)), 1000 * px / Math.max(0.01, Math.abs(ux))), gap = 58, start = p[0] || p[1] ? -reach : 0;
    for (let s = ((gapPhase * 9) % gap + gap) % gap; s < reach; s += gap) { const at = start + s, x = (shift - z0) * px + ux * at, y = H / 2 + uy * at, fade = Math.min(1, s / 30, (reach - s) / 30) * Math.min(1, amp * 1.1); g.strokeStyle = `rgba(${C.inkA},${0.9 * fade})`; g.beginPath(); g.moveTo(x - 8 * ux + 6 * uy, y - 8 * uy - 6 * ux); g.lineTo(x, y); g.lineTo(x - 8 * ux - 6 * uy, y - 8 * uy + 6 * ux); g.stroke(); }
  });
  const a = -z0 / wide * W, b = (S.d - z0) / wide * W; g.strokeStyle = C.ink; g.lineWidth = 2; for (const x of [a, b]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  g.font = '600 14px "Instrument Sans",system-ui,sans-serif'; g.textAlign = 'center';
  const tag = (t, x, y) => { t = tr(t); const w = g.measureText(t).width + 14; x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x)); g.fillStyle = `rgb(${C.bg})`; g.fillRect(x - w / 2, y - 16, w, 23); g.fillStyle = C.ink; g.fillText(t, x, y); };
  tag('Prism', a / 2, 26); tag(S.shape === 'flat' ? 'Plate' : 'Lens', (b + W) / 2, 26); tag(`${{ air: 'Air', water: 'Water', own: 'Gap' }[S.gm]}, ${S.d} nm`, (a + b) / 2, H - 14);
}
function drawSpot() {
  const [g, W, H] = fit($('spot')), c = Math.cos(S.deg * Math.PI / 180), hue = beamRGB(S.lam), N = 500;
  const T = r => gapT(O, S.lam, S.deg, S.g0 + (S.shape === 'flat' ? 0 : r * r / (2 * S.R) * 1e6), S.pol);
  const paint = (x0, y0, w, h, half) => { // half = half-width in mm
    const nx = Math.round(w), ny = Math.round(h), tab = Float64Array.from({ length: N + 1 }, (_, i) => T(i / N * half * 1.5)); buf.width = nx; buf.height = ny; const b = buf.getContext('2d'), im = b.createImageData(nx, ny);
    for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o += 4) { const x = (i / nx * 2 - 1) * half, y = (j / ny * 2 - 1) * half * h / w, u = Math.min(N, (S.shape === 'cyl' ? Math.abs(x) : Math.hypot(x, y)) / (half * 1.5) * N), k = Math.min(N - 1, Math.floor(u)), t = tab[k] + (tab[k + 1] - tab[k]) * (u - k), I = Math.exp(-2 * ((x * c) ** 2 + y * y) / S.bw ** 2) * (1 - t); for (let q = 0; q < 3; q++) im.data[o + q] = hue[q] * I + 12 * (1 - I); im.data[o + 3] = 255; }
    b.putImageData(im, 0, 0); g.drawImage(buf, x0, y0, w, h);
  };
  const half = 1.35 * S.bw / c, z = Math.min(150, W * 0.38), zh = Math.min(half, 0.3 * Math.sqrt(S.R / 34.6)); paint(0, 0, W, H, half);
  if (S.shape !== 'flat' && zh < half * 0.7) {
  const bs = zh / half * W / 2; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(W / 2 - bs, H / 2 - bs, 2 * bs, 2 * bs);
  paint(W - z - 8, H - z - 8, z, z, zh); g.strokeRect(W - z - 8, H - z - 8, z, z);
  g.fillStyle = '#fff'; g.font = '600 13px "Instrument Sans",system-ui,sans-serif'; g.textAlign = 'left'; g.fillText(tr(`${(2 * zh).toFixed(2)} mm close-up`), W - z - 8, H - z - 15);
  }
  g.fillStyle = '#fff'; g.font = '600 13px "Instrument Sans",system-ui,sans-serif'; g.textAlign = 'left'; g.fillText(tr(`${(2 * half).toFixed(1)} mm across`), 10, H - 12);
  const e2 = Math.exp(-2); let r = 0; if (T(0) > e2) { let hi = 100; for (let i = 0; i < 50; i++) { const m = (r + hi) / 2; T(m) > e2 ? r = m : hi = m; } }
  const what = S.shape === 'cyl' ? 'dark stripe' : 'dark spot';
  $('spotnote').textContent = S.deg < critical(O, S.lam) ? 'Below the critical angle light simply refracts across, so there is no tunneling here.' : gapWave(O, S.lam, S.deg).l2 <= 0 ? 'The lens index is too low to accept light at this angle, so everything reflects.' : S.shape === 'flat' ? `A uniform gap dims the whole beam evenly: ${pct(T(0))} crosses everywhere.` : r ? `The ${what} is ${(2 * r).toPrecision(2)} mm across, measured where 13.5% (1/e²) of the light crosses.` : 'No part of the gap is thin enough for 13.5% (1/e²) of the light to cross.';
}
function drawLens() { // side view, true to scale: a 25 mm lens on the prism face, with the beam that meets it
  const el = $('lens'), W = el.clientWidth, H = 250, k = Math.min((W - 20) / 30, 9), y0 = 128, cx = W / 2, a = 12.5, flat = S.shape === 'flat', R = S.R, half = Math.min(a, R), sag = flat ? 0 : R - Math.sqrt(R * R - half * half), top = Math.max(sag + 1.5, 4);
  const X = v => cx + v * k, Y = v => y0 - v * k, arc = flat ? `M${X(-a)} ${Y(0)}L${X(a)} ${Y(0)}` : svgLine(Array.from({ length: 61 }, (_, i) => { const x = (i / 30 - 1) * half; return [X(x), Y(R - Math.sqrt(Math.max(0, R * R - x * x)))]; }));
  const th = S.deg * Math.PI / 180, foot = Math.max(1.5, S.bw / Math.cos(th) * k), L = 700, dx = Math.sin(th) * L, dy = Math.cos(th) * L, c = `var(${css(S.lam)})`;
  const share = Math.min(1, beamShare(O, S.lam, S.deg, S.pol, S.bw, S.R, S.g0, S.shape)), sl = O.prism(S.lam) * Math.sin(th) / O.lens(S.lam), up = top * k, ux = sl < 1 ? up * sl / Math.sqrt(1 - sl * sl) : 0;
  const beam = (x, y, o) => `<path d="M${cx - foot} ${y0}L${cx + foot} ${y0}L${cx + foot + x} ${y0 + y}L${cx - foot + x} ${y0 + y}Z" fill="${c}" opacity="${o}"/>`;
  el.innerHTML = `<defs><clipPath id="pr"><rect x="0" y="${y0}" width="${W}" height="${H - y0}" rx="12"/></clipPath><clipPath id="le"><path d="${arc}L${X(half)} ${Y(top)}L${X(-half)} ${Y(top)}Z"/></clipPath></defs><rect x="0" y="${y0}" width="${W}" height="${H - y0}" rx="12" fill="var(--field)"/><g clip-path="url(#pr)">${beam(-dx, dy, 0.85)}${beam(dx, dy, 0.12 + 0.73 * (1 - share))}</g><path d="${arc}L${X(half)} ${Y(top)}L${X(-half)} ${Y(top)}Z" fill="var(--blue)" fill-opacity=".16" stroke="var(--blue)" stroke-width="1.5" stroke-linejoin="round"/>${share > 1e-6 && sl < 1 ? `<g clip-path="url(#le)">${beam(ux, -up, (0.15 + 0.7 * Math.sqrt(share)).toFixed(2))}</g>` : ''}<line x1="0" x2="${W}" y1="${y0}" y2="${y0}" stroke="var(--ink)" stroke-width="1"/><text x="${cx}" y="${H - 14}" text-anchor="middle">prism</text>`;
}
function chartL() {
  const el = $('cmp'), W = el.clientWidth, H = 300, L = 52, data = readData(), ns = data.map(p => p.nm), n0 = Math.min(380, ...ns), n1 = Math.max(700, ...ns), x = n => L + 14 + (n - n0) / (n1 - n0) * (W - L - 40);
  const ratio = n => { const p = Math.min(0.999999, beamShare(O, n, S.deg, S.pol, S.bw, S.R, S.g0, S.shape)); return p / (1 - p); };
  const rows = (data.length ? data : LASERS).map(l => ({ ...l, model: ratio(l.nm) })), all = rows.flatMap(l => [l.model, l.ratio || 1]);
  const lo = Math.max(-14, Math.min(-3, Math.floor(Math.log10(Math.max(1e-300, Math.min(...all))) - 0.8))), [y, grid] = frame(W, H, L, lo); let s = grid;
  for (let n = Math.ceil(n0 / 100) * 100; n <= n1; n += n1 - n0 > 400 ? 200 : 100) s += `<text x="${x(n)}" y="${H - 20}" text-anchor="middle">${n}</text>`;
  s += `<text x="${(L + W) / 2}" y="${H - 3}" text-anchor="middle">wavelength, nm</text>`;
  s += `<path d="${svgLine(Array.from({ length: 33 }, (_, i) => n0 + i * (n1 - n0) / 32).map(n => [x(n), y(ratio(n))]))}" fill="none" stroke="var(--mute)" stroke-width="2"/>`;
  const few = rows.length < 5;
  for (const l of rows) {
    const X = x(l.nm), b = y(l.model), c = `var(${css(l.nm)})`, a = l.ratio ? y(l.ratio) : b, up = a <= b;
    if (l.ratio) s += `<line x1="${X}" x2="${X}" y1="${a}" y2="${b}" stroke="${c}" stroke-dasharray="3 4"/><circle cx="${X}" cy="${a}" r="7" fill="var(--bg)" stroke="${c}" stroke-width="3"/>` + (few ? `<text class="ink" x="${X}" y="${up ? a < 26 ? a + 23 : a - 13 : a + 23}" text-anchor="middle">${pct(l.ratio)}</text>` : '');
    s += `<circle cx="${X}" cy="${b}" r="6" fill="${c}"/>` + (few ? `<text x="${X}" y="${l.ratio && !up ? b - 12 : b + 21}" text-anchor="middle">${pct(l.model)}</text>` : '');
  }
  el.innerHTML = s;
  $('tab').innerHTML = rows.map(l => `<tr><td>${l.nm} nm</td><td>${pct(l.model)}</td><td>${l.ratio ? pct(l.ratio) : 'none yet'}</td><td>${l.ratio && l.model > 1e-14 ? (v => v >= 1e4 ? 'over 10,000×' : +v.toPrecision(2) + '×')(l.ratio / l.model) : ''}</td></tr>`).join('');
}

// ---- keep everything in step ----
let dirty = true;
function sync() {
  optics();
  for (const id in CTL) { $(id).value = S[id]; $('o-' + id).textContent = CTL[id][4](S[id]); }
  const on = (id, v) => $(id).setAttribute('aria-pressed', !!v);
  PRESETS.forEach((_, i) => on('p-' + i, S.preset === i)); LASERS.forEach(l => on('l-' + l.id, S.lam === l.nm));
  for (const k of ['u', 's', 'p']) on('pol-' + k, S.pol === k);
  on('single', S.kind === 'single'); on('double', S.kind === 'double'); on('view3', S.view === 3); on('view2', S.view === 2); 
  SETUPS.forEach((_, i) => on('s-' + i, S.setup === i)); for (const k in SHAPES) on('sh-' + k, S.shape === k);
  for (const k of ['pm', 'gm', 'lm']) { $(k).value = S[k]; $('x-' + k).hidden = S[k] !== 'own'; }
  $('curve').hidden = S.shape === 'flat'; $('Rs').value = Math.log(S.R / RMIN) / Math.log(RMAX / RMIN) * 1000;
  for (const [k, v] of [['Rn', S.R], ['fn', S.R / power()]]) if (document.activeElement !== $(k)) $(k).value = +v.toPrecision(4);
  if ($('data').value !== S.data) $('data').value = S.data;
  $('setnote').textContent = S.setup >= 0 ? SETUPS[S.setup][2] : 'Your own setup.';
  const sp = gapT(O, S.lam, S.deg, S.d, 's');
  $('note').textContent = S.preset >= 0 ? PRESETS[S.preset][2] : S.preset === -2 ? `This wall copies a ${S.d} nm air gap at ${S.lam} nm and ${S.deg}°. The one-energy answer below equals the light's s-polarized transmission, ${pct(sp)}.` : S.V < 0 ? 'Your own pit. The electron always has enough energy to pass, so any reflection is purely a wave effect.' : S.E < S.V ? `Your own setup. The electron is ${(S.V - S.E).toFixed(2)} eV short of the top, so anything on the far side has tunneled.` : 'Your own setup. The electron has enough energy to clear the wall, so this is not tunneling, though part of the wave can still reflect.';
  $('nPkt').textContent = pct(packetTransmission(S.E, S.sigma, S.kind, S.V, S.w)); $('nOne').textContent = pct(transmission(S.E, S.kind, S.V, S.w));
  const { k2 } = gapWave(O, S.lam, S.deg);
  $('gT').textContent = pct(gapT(O, S.lam, S.deg, S.d, S.pol)); $('gK').textContent = k2 > 0 ? (1 / Math.sqrt(k2)).toFixed(0) + ' nm' : 'none'; $('gC').textContent = critical(O, S.lam) < 90 ? critical(O, S.lam).toFixed(1) + '°' : 'none';
  chartE(); buildGap(); light = true; dirty = true;
}
let light = true;
function loop(now) {
  const dt = Math.min(50, now - lastT); lastT = now;
  if (playing && pk.t < pk.tEnd && !document.hidden) {
    const n = Math.max(1, Math.round(pk.tEnd / pk.dt * dt / 11000 * S.speed)), stop = performance.now() + 24;
    for (let i = 0; i < n && pk.t < pk.tEnd && performance.now() < stop; i++) pk.step();
    if (dots.length) { dots = []; tally(); }
    if (pk.t >= pk.tEnd) label();
    dirty = true;
  }
  if (dirty) { drawWave(); numbers(); dirty = false; }
  const r = $('gap').getBoundingClientRect(), seen = r.bottom > 0 && r.top < innerHeight;
  if (seen && !still) { gapPhase += dt * 0.003; drawGap(); }
  if (light) { drawGap(); drawSpot(); drawLens(); chartL(); light = false; }
  requestAnimationFrame(loop);
}
const redraw = () => { colours(); chartE(); light = dirty = true; };
const start = d => {
  if (d && d.S) Object.assign(S, d.S);
  optics();
  colours(); restart(); if (playing) while (pk.t < pk.tEnd * 0.3) pk.step();
  sync(); new ResizeObserver(redraw).observe(document.body);
  document.fonts?.ready.then(redraw); addEventListener('langchange', redraw);
  requestAnimationFrame(loop);
};
window.claude?.hot?.snapshot(() => ({ S }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
}
