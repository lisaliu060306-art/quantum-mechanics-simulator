'use strict';
// The layout class: draw a chip, check it, and save it as a GDS file. Lengths are in micrometres. Everything here is our own design.
const CHIP = 5000, LAYERS = { etch: [1, 'Metal removed'], junction: [2, 'Junction'], trap: [3, 'Flux holes'], mark: [4, 'Alignment marks'] };
const LAYOUT_START = { len: 4.6, rows: 3, r: 25, w: 10, s: 9, isle: 1, jw: 0.35, bridge: 0.2, H: 0.5, deg: 25, pitch: 110, keep: 5 };
const LAYOUT_ANSWER = { len: 4.3, rows: 6, r: 40, w: 10, s: 6, isle: 20, jw: 0.22, bridge: 0.2, H: 0.5, deg: 25, pitch: 50, keep: 30 };
const JC = 0.5, BIAS = 0.03, SEP = 20, STEM = 150; // junction µA per µm², how much openings grow when printed, metal between resonator and feed line, first straight piece
const junctionOf = p => { const under = 2 * p.H * Math.tan(p.deg * PI / 180) - (p.bridge - BIAS), wide = p.jw + BIAS, area = Math.max(0, under) * wide; return { under, wide, area, Ic: JC * area * 1000, LJ: area > 0 ? ljOf(JC * area * 1000) : Infinity }; };
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// A pocket with metal shapes left standing in it, as plain rectangles
function pocket([X0, Y0, X1, Y1], metal) {
  const cut = (a, b, k) => [...new Set([a, b, ...metal.flatMap(m => [m[k], m[k + 2]]).filter(v => v > a && v < b)])].sort((p, q) => p - q), xs = cut(X0, X1, 0), ys = cut(Y0, Y1, 1), out = [];
  for (let j = 0; j + 1 < ys.length; j++) { let from = null; for (let i = 0; i < xs.length; i++) { const free = i + 1 < xs.length && !metal.some(m => m[0] <= xs[i] && m[2] >= xs[i + 1] && m[1] <= ys[j] && m[3] >= ys[j + 1]); if (free && from === null) from = xs[i]; if (!free && from !== null) { out.push(rect(from, ys[j], xs[i], ys[j + 1])); from = null; } } }
  return out;
}
// Corner points with rounded corners, as closely spaced points
function smooth(p, r) {
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const u = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [(a[0] - b[0]) / l, (a[1] - b[1]) / l]; }, a = u(p[i - 1], p[i]), b = u(p[i + 1], p[i]), c = [p[i][0] + (a[0] + b[0]) * r, p[i][1] + (a[1] + b[1]) * r];
    for (let k = 0; k <= 12; k++) { const t = k / 12 * PI / 2; out.push([c[0] - b[0] * r * Math.cos(t) - a[0] * r * Math.sin(t), c[1] - b[1] * r * Math.cos(t) - a[1] * r * Math.sin(t)]); }
  }
  out.push(p.at(-1)); return out.filter((q, i) => !i || Math.hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]) > 1e-6);
}
// A strip that follows a path, between two offsets from its centre
function strip(path, a, b) {
  const n = path.map((q, i) => { const p = path[Math.max(0, i - 1)], s = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(s[0] - p[0], s[1] - p[1]); return [-(s[1] - p[1]) / l, (s[0] - p[0]) / l]; });
  return [...path.map((q, i) => [q[0] + n[i][0] * a, q[1] + n[i][1] * a]), ...path.map((q, i) => [q[0] + n[i][0] * b, q[1] + n[i][1] * b]).reverse()];
}
function layoutOf(p) {
  const m = meander(p.len, p.rows, 2 * p.r, p.r, STEM), ok = m.W >= 2 * p.r + 1, half = p.w / 2 + p.s, tall = STEM + p.rows * 2 * p.r, top = Math.round(tall / 2), shapes = { etch: [], junction: [], trap: [], mark: [] };
  const wA = 240, hA = 110, x = p.isle / 2, y0 = top + 50, isles = [[-x - wA, y0, -x, y0 + hA], [x, y0, x + wA, y0 + hA]], arm = [-x - wA + 20, top, -x - 20, top + 16], box = [-x - wA - 50, top - 60, x + wA + 50, y0 + hA + 50];
  const cx = (arm[0] + arm[2]) / 2, line = m.p.map(([a, b]) => [a + cx, b + top]), low = m.low + top, feed = low - 2 * half - SEP, stem = [cx - p.w / 2, box[1], cx + p.w / 2, top]; // the resonator starts under island 1
  shapes.etch.push(...pocket(box, [...isles, arm, stem]));
  const path = ok ? smooth([[cx, box[1]], ...line.slice(1)], p.r) : [];
  if (ok) shapes.etch.push(strip(path, p.w / 2, half), strip(path, -p.w / 2, -half));
  const E = CHIP / 2, pad = 75, pg = 45, x1 = E - 150, x2 = E - 350, x3 = E - 550; // bond pads, tapering down to the feed line
  for (const k of [1, -1]) shapes.etch.push([[-x3, feed + k * p.w / 2], [x3, feed + k * p.w / 2], [x3, feed + k * half], [-x3, feed + k * half]]);
  for (const s of [1, -1]) { for (const k of [1, -1]) shapes.etch.push([[s * x3, feed + k * p.w / 2], [s * x2, feed + k * pad], [s * x1, feed + k * pad], [s * x1, feed + k * (pad + pg)], [s * x2, feed + k * (pad + pg)], [s * x3, feed + k * half]]); shapes.etch.push(rect(s > 0 ? x1 : -x1 - pg, feed - pad - pg, s > 0 ? x1 + pg : -x1, feed + pad + pg)); }
  const jy = y0 + hA / 2, tip = p.bridge / 2; for (const s of [1, -1]) shapes.junction.push(rect(Math.min(s * tip, s * (x + 5)), jy - p.jw / 2, Math.max(s * tip, s * (x + 5)), jy + p.jw / 2));
  for (const a of [1, -1]) for (const b of [1, -1]) { const u = a * 2300, v = b * 2300; shapes.mark.push(rect(u - 100, v - 5, u + 100, v + 5), rect(u - 5, v - 100, u + 5, v - 5), rect(u - 5, v + 5, u + 5, v + 100)); }
  // Flux holes: 5 µm squares on a grid, left out wherever their edge comes nearer to a line, pocket, pad or mark than the keep-out
  const far = (px, py) => { // distance from a hole's edge to the nearest cut in the metal
    const R = ([a, b, c, d]) => Math.hypot(Math.max(a - px, 0, px - c), Math.max(b - py, 0, py - d)); let D = Math.min(R(box), Math.abs(px) <= x3 ? Math.abs(py - feed) - half : 1e9, R([x3, feed - pad - pg, x1 + pg, feed + pad + pg]), R([-x1 - pg, feed - pad - pg, -x3, feed + pad + pg]), Math.hypot(Math.max(0, Math.abs(Math.abs(px) - 2300) - 100), Math.max(0, Math.abs(Math.abs(py) - 2300) - 100)));
    if (ok && D > 0 && py < box[1] + 200 && py > low - 200 && Math.abs(px - cx) < m.W / 2 + 200) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]]; D = Math.min(D, R([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]) - half); }
    return D - 2.5;
  };
  let nearest = Infinity; const N = Math.floor((E - 60) / p.pitch);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) { const u = i * p.pitch, v = j * p.pitch, D = far(u, v); if (D >= p.keep) { nearest = Math.min(nearest, D); shapes.trap.push(rect(u - 2.5, v - 2.5, u + 2.5, v + 2.5)); } }
  return { shapes, ok, W: m.W + 2 * half, tall, box, low, feed, cx, jy, top, clear: 2 * p.r - 2 * half, path, nearest };
}
// Each check: name, value, pass, what to do, class to reread
function layoutChecks(p, L) {
  const f = quarter(1) / p.len, Z = cpwZ(p.w, p.s), J = junctionOf(p);
  return [
    ['Resonator length gives 7 GHz', `${f2(f)} GHz`, Math.abs(f / 7 - 1) < 0.01, 'Longer is lower. Aim within 1%.', 10],
    ['Lines are close to 50 Ω', `${f1(Z)} Ω`, Math.abs(Z - 50) < 2, 'A narrower gap lowers the impedance.', 10],
    ['Resonator fits its 1 mm square', L.ok ? `${Math.round(L.W)} by ${Math.round(L.tall)} µm` : 'cannot be folded', L.ok && L.W <= 1000 && L.tall <= 1000, 'More runs make it narrower and taller.', 10],
    ['Runs do not talk to each other', `${Math.round(L.clear)} µm of metal between`, L.clear >= 40, 'Keep at least 40 µm of metal between runs. A larger bend moves them apart.', 9],
    ['Every gap can be printed', `smallest is ${Math.min(p.s, p.isle)} µm`, Math.min(p.s, p.isle) >= 2, 'This factory cannot print gaps under 2 µm. Move the islands apart.', 10],
    ['Junction has the right size', Number.isFinite(J.LJ) ? `${f1(J.LJ)} nH` : 'no overlap', Math.abs(J.LJ / 9 - 1) < 0.05, 'Aim for 9 nH. A wider finger lowers the inductance.', 6],
    ['Flux holes stay away from the lines', `${Number.isFinite(L.nearest) ? Math.floor(L.nearest) : 'none'} µm away`, L.nearest >= 20 && L.nearest < 1e9, 'Holes closer than 20 µm disturb the field of the line. Raise the keep-out.', 10],
    ['Flux holes are close together', `one every ${p.pitch} µm`, p.pitch <= 60, 'Trapped flux needs a hole nearby. Go to 60 µm or less.', 8]];
}
// GDSII: a list of small records. Each has its length, its type and its data.
function gdsBytes(shapes, name = 'MY_CHIP') {
  const parts = []; let size = 0; const rec = (type, bytes) => { const b = new Uint8Array(4 + bytes.length); new DataView(b.buffer).setUint16(0, b.length); new DataView(b.buffer).setUint16(2, type); b.set(bytes, 4); parts.push(b); size += b.length; };
  const i16 = a => { const v = new DataView(new ArrayBuffer(2 * a.length)); a.forEach((x, i) => v.setInt16(2 * i, x)); return new Uint8Array(v.buffer); }, i32 = a => { const v = new DataView(new ArrayBuffer(4 * a.length)); a.forEach((x, i) => v.setInt32(4 * i, x)); return new Uint8Array(v.buffer); }, text = t => new TextEncoder().encode(t.length % 2 ? t + '\0' : t);
  const real = x => { let e = 64; while (x >= 1) { x /= 16; e++; } while (x < 1 / 16) { x *= 16; e--; } const b = new Uint8Array(8); b[0] = e; for (let i = 1; i < 8; i++) { x *= 256; b[i] = Math.floor(x); x -= b[i]; } return b; };
  const time = [2027, 1, 1, 0, 0, 0, 2027, 1, 1, 0, 0, 0];
  rec(0x0002, i16([600])); rec(0x0102, i16(time)); rec(0x0206, text('LIB')); rec(0x0305, new Uint8Array([...real(1e-3), ...real(1e-9)])); rec(0x0502, i16(time)); rec(0x0606, text(name)); // one step is a nanometre
  for (const [k, list] of Object.entries(shapes)) for (const poly of list) { rec(0x0800, []); rec(0x0D02, i16([LAYERS[k][0]])); rec(0x0E02, i16([0])); rec(0x1003, i32([...poly, poly[0]].flatMap(q => q.map(v => Math.round(v * 1000))))); rec(0x1100, []); }
  rec(0x0700, []); rec(0x0400, []);
  const out = new Uint8Array(size); let at = 0; for (const b of parts) { out.set(b, at); at += b.length; } return out;
}
const LAYOUT_CODE = [
`import numpy as np

def fold(total, runs, r, stem=150):      # all in micrometres
    """Corner points of a folded line whose length along the curve is total."""
    corners = 1 + 2*runs
    saved = corners*(2 - np.pi/2)*r      # a rounded corner is shorter than a square one
    width = (total + saved - stem - runs*2*r)/(runs + 0.5)
    x, y = -width/2, -stem
    points = [(0, 0), (0, y), (x, y)]
    for _ in range(runs):
        y -= 2*r; points.append((x, y))
        x = -x;   points.append((x, y))
    return np.array(points), width, saved

for runs in [3, 5, 7]:
    points, width, saved = fold(4300, runs, r=40)
    length = np.abs(np.diff(points, axis=0)).sum() - saved
    print(f"{runs} runs: {width:.0f} um wide, {150 + runs*80} um tall, length {length:.0f} um")`,
`phi0 = 2.067833848e-15
Jc = 0.5                                 # microamps per square micrometre
grow = 0.03                              # openings print this much larger, um

def finger(LJ, bridge=0.20, height=0.50, angle=25):
    """Finger width to draw, in micrometres, for a junction inductance in nH."""
    Ic = phi0/(2*np.pi*LJ*1e-9)*1e6      # microamps
    area = Ic/Jc
    overlap = 2*height*np.tan(np.radians(angle)) - (bridge - grow)
    return area/overlap - grow, area, overlap

for LJ in [7, 9, 11]:
    draw, area, overlap = finger(LJ)
    print(f"{LJ:2d} nH: area {area:.3f} um2, overlap {overlap:.3f} um, draw {draw:.3f} um")`,
`import struct

def record(kind, data=b""):
    return struct.pack(">HH", len(data) + 4, kind) + data

def real(x):                             # GDS has its own way to write a decimal number
    e = 64
    while x >= 1: x /= 16; e += 1
    while x < 1/16: x *= 16; e -= 1
    return bytes([e]) + int(x*2**56).to_bytes(7, "big")

def gds(shapes):                         # shapes: a list of (layer, points in um)
    date = struct.pack(">12h", *[2027, 1, 1, 0, 0, 0]*2)
    out = record(0x0002, struct.pack(">h", 600)) + record(0x0102, date) + record(0x0206, b"LIB\\0")
    out += record(0x0305, real(1e-3) + real(1e-9)) + record(0x0502, date) + record(0x0606, b"CHIP")
    for layer, points in shapes:
        xy = [round(v*1000) for p in [*points, points[0]] for v in p]
        out += record(0x0800) + record(0x0D02, struct.pack(">h", layer)) + record(0x0E02, b"\\0\\0")
        out += record(0x1003, struct.pack(f">{len(xy)}i", *xy)) + record(0x1100)
    return out + record(0x0700) + record(0x0400)

square = [(0, 0), (240, 0), (240, 110), (0, 110)]
data = gds([(1, square)])
print(len(data), "bytes, starting", data[:6].hex(" "))`
];
const LAYOUT_QUIZ = {
  layers: [['The drawing shows a shape on the “metal removed” layer. What is there on the finished chip?', ['Metal', 'Bare silicon', 'A junction'], 1, 'The whole chip starts covered in metal. The drawing says where to take it away.'], ['Why put the junction on its own layer?', ['It is made in a separate step, with a finer tool', 'It is a different colour', 'It has to be larger'], 0, 'One layer is one step in the factory. The lines are printed with light. A junction needs an electron beam.']],
  fold: [['You round the corners of a folded wire, but keep the same corner points. What happens to its length?', ['It gets longer', 'It stays the same', 'It gets shorter'], 2, 'Each corner saves (2 − π/2) times the radius. Forget it and the resonator is too high in frequency.'], ['Two runs lie very close together. What goes wrong?', ['They break', 'They couple, and the frequency moves', 'Nothing'], 1, 'Each run feels the field of the next one, so the simple length formula stops working.']],
  junction: [['Everything prints 30 nm wider than drawn. You want a finger 250 nm wide. What do you draw?', ['220 nm', '250 nm', '280 nm'], 0, 'Draw it smaller by the amount it will grow. This is called bias.'], ['The resist turns out thicker than planned. What happens to the overlap?', ['It shrinks', 'It grows', 'Nothing'], 1, 'The metal slides further sideways under the bridge before it lands. A larger junction has a lower inductance.']],
  holes: [['What do the small holes do?', ['Let light in', 'Hold trapped magnetic flux still', 'Save metal'], 1, 'Flux that moves costs energy. A hole gives it a place to stay.']]
};
function drawChip(cv, p, L, view, on = {}) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 600, H = Math.round(W * (W < 480 ? 0.9 : 0.62)); cv.style.height = H + 'px'; if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
  const g = cv.getContext('2d'), css = getComputedStyle(cv), col = n => css.getPropertyValue(n).trim(), V = { chip: [0, 0, CHIP + 200], cell: [0, (L.box[3] + L.feed) / 2, Math.max(1150, (L.box[3] - L.feed + 160))], junction: [0, L.jy, 4.5] }[view], k = view === 'junction' ? W / V[2] : Math.min(W, H) / V[2], X = x => W / 2 + (x - V[0]) * k, Y = y => H / 2 - (y - V[1]) * k;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = col('--deep'); g.fillRect(0, 0, W, H); g.fillStyle = col('--metal'); g.fillRect(X(-CHIP / 2), Y(CHIP / 2), CHIP * k, CHIP * k);
  for (const [n, c] of [['etch', '--etch'], ['trap', '--etch'], ['mark', '--mark'], ['junction', '--red']]) if (on[n] !== false) { g.fillStyle = col(c); g.beginPath(); for (const q of L.shapes[n]) { const [a, b] = q[0]; if (n === 'trap' && (X(a) < -20 || X(a) > W + 20 || Y(b) < -20 || Y(b) > H + 20)) continue; if (n === 'trap' && k < 0.4) { g.rect(X(a), Y(b), 1.2, 1.2); continue; } q.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); } g.fill(); }
  if (on.junction !== false && view !== 'junction') { g.strokeStyle = col('--red'); g.lineWidth = 2.5; g.beginPath(); g.arc(X(0), Y(L.jy), view === 'chip' ? 7 : 11, 0, 7); g.stroke(); }
  const tag = (t, x, y, a = 'center') => { t = I18N.tr(t); g.font = `600 14px ${css.fontFamily}`; g.textAlign = 'left'; const w = g.measureText(t).width + 14; let l = a === 'center' ? x - w / 2 : a === 'left' ? x : x - w; l = Math.max(6, Math.min(W - w - 6, l)); y = Math.max(20, Math.min(H - 10, y)); g.fillStyle = col('--deep'); g.fillRect(l, y - 16, w, 23); g.fillStyle = col('--ink'); g.fillText(t, l + 7, y); };
  if (view === 'chip') { tag('Bond pad', X(-2250), Y(L.feed + 200), 'left'); tag('Feed line', X(1300), Y(L.feed + 90)); tag('5 mm', W / 2, H - 14); }
  if (view === 'cell') { tag('Island 1', X((L.box[0] + 0) / 2), Y(L.box[3] + 14)); tag('Island 2', X(L.box[2] / 2 + 60), Y(L.box[3] + 14)); if (L.ok) tag('Resonator', X(L.cx), Y(L.low + p.r)); tag('Feed line', X(330), Y(L.feed - 40)); }
  if (view === 'junction') {
    const J = junctionOf(p); if (J.under > 0) { g.fillStyle = col('--ink'); g.fillRect(X(-J.under / 2), Y(L.jy + J.wide / 2), J.under * k, J.wide * k); }
    const y = Y(L.jy - J.wide / 2); tag('First finger', X(-1.4), y + 34); tag('Second finger', X(1.4), y + 34); tag(J.under > 0 ? 'Overlap' : 'no overlap', W / 2, Y(L.jy + J.wide / 2) - 18); tag('4.5 µm', W / 2, H - 14);
  }
}
function shadow(p) { // the junction seen from the side, before the resist is washed away
  const J = junctionOf(p), S = 300, b = (p.bridge - BIAS) * S, h = p.H * S, d = h * Math.tan(p.deg * PI / 180), X = x => 380 + x, base = 262, top = base - h, t = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${s}</text>`, a1 = -b / 2 + d, a2 = b / 2 - d;
  const ray = (x, s) => `<path d="M${X(x - s * 0.55 * d)} ${top - h * 0.55}L${X(x + s * d)} ${base - 14}" stroke="var(--${s > 0 ? 'blue' : 'red'})" stroke-width="1.5" stroke-dasharray="5 5"/>`, tall = Math.min(top - 28, top - h * 0.55 - 6);
  return `<svg viewBox="0 ${Math.min(0, tall)} 760 ${320 - Math.min(0, tall)}" role="img" aria-label="Side view of the junction: two metal films slide under a bridge from opposite sides and overlap"><rect x="0" y="${base}" width="760" height="30" fill="var(--line)"/>
<rect x="${X(-b / 2)}" y="${top - 22}" width="${b}" height="22" fill="var(--mute)"/><path d="M0 ${top - 22}H90V${top}H0ZM760 ${top - 22}H670V${top}H760Z" fill="var(--mute)"/>
<path d="M${X(-290 + d)} ${base}H${X(a1)}V${base - 11}H${X(-290 + d)}Z" fill="var(--blue)"/><path d="M${X(290 - d)} ${base}H${X(Math.max(a1, a2))}V${base - 11}${a2 < a1 ? `H${X(a1)}V${base - 22}H${X(a2)}V${base - 11}H${X(a1)}V${base - 22}H${X(290 - d)}` : `H${X(290 - d)}`}Z" fill="var(--red)"/>${ray(-b / 2, 1)}${ray(b / 2, -1)}
${t(380, top - 32, 'bridge')}${t(45, top - 32, 'resist')}${t(150, base + 20, 'first film')}${t(610, base + 20, 'second film')}${J.under > 0 ? `<path d="M${X(a2)} ${base + 36}H${X(a1)}" stroke="var(--ink)" stroke-width="2"/>${t(380, base + 54, `overlap ${f2(J.under)} µm`)}` : t(380, base + 54, 'no overlap')}</svg>`;
}
function layoutClass() {
  const i = LESSONS.length + 2, P = saved.layout = { ...LAYOUT_START, ...saved.layout }, S = { view: 'cell', on: {} };
  const K = { len: ['Resonator length', 3, 6, 0.02, ' mm'], rows: ['Number of runs', 2, 10, 1, ''], r: ['Bend radius', 15, 80, 1, ' µm'], s: ['Gap beside each line', 2, 15, 0.5, ' µm'], isle: ['Between the islands', 1, 60, 1, ' µm'], jw: ['Finger width, drawn', 0.05, 0.6, 0.01, ' µm'], bridge: ['Bridge width, drawn', 0.08, 0.5, 0.01, ' µm'], H: ['Height of the bridge', 0.2, 0.7, 0.01, ' µm'], deg: ['Angle of the metal beam', 10, 40, 1, '°'], pitch: ['Distance between holes', 40, 300, 5, ' µm'], keep: ['Keep-out around lines', 0, 100, 5, ' µm'] };
  const slide = (id, w) => { const [n, a, b, st, u] = K[id]; return `<label for="${w}-${id}"><span>${n}</span><output></output><input type="range" id="${w}-${id}" data-k="${id}" min="${a}" max="${b}" step="${st}" data-u="${u}"></label>`; };
  const cell = (n, label) => `<div class="pycell"><h3>In Python</h3><p>${label}</p>${cellHtml({ key: 'layout-' + n, space: 'layout', before: LAYOUT_CODE.slice(0, n).map((c, j) => ['layout-' + j, c]), code: LAYOUT_CODE[n], out: LAYOUT_OUT[n], label: 'Python for this step' })}</div>`;
  const pic = (v, label) => `<canvas class="layout" data-v="${v}" role="img" aria-label="${label}"></canvas>`;
  page.innerHTML = `<section class="band idea"><p class="mute" style="margin:0 0 12px"><a href="#start">All classes</a> · Class ${i + 1} of ${LESSONS.length + EXTRA.length}</p><h1>Draw the chip</h1><p>A factory cannot use capacitances and frequencies. It needs shapes. In this class you turn the circuit from class 18 into a drawing, fix the mistakes in it, and save it as the file a factory reads.</p></section>
<section class="band tint"><h2>1. Draw what to remove</h2><p>The chip starts as silicon covered in metal. Each layer in the drawing is one step in the factory. Switch the layers off and on to see what each one does.</p><div class="lab"><div>${pic('chip', 'The whole chip: a feed line between two bond pads, and one qubit with its resonator')}</div><div class="ctl">${Object.entries(LAYERS).map(([k, [n, t]]) => `<button data-layer="${k}" aria-pressed="true">Layer ${n}: ${t}</button>`).join('')}<p class="mute">The red ring marks the junction, which is far too small to see from here.</p></div></div>
<div class="plan"><div><h3>Bond pads</h3><p>Large squares at the edge, where thin wires connect the chip to the outside. They taper so the impedance stays near 50 Ω all the way.</p></div><div><h3>Alignment marks</h3><p>Crosses near the corners. The junction step finds them first, so that it lands on the islands and not beside them.</p></div><div><h3>Airbridges</h3><p>The feed line cuts the ground metal in two. On a larger chip, small metal arches hop over the lines and join the two halves again. They get a layer of their own.</p></div><div><h3>A name and a version</h3><p>Write both on the chip itself, large enough to read by eye. After a year in a box, all chips look the same.</p></div></div>${mcHtml(LAYOUT_QUIZ, 'layers')}</section>
<section class="band"><h2>2. Fold the resonator</h2><p>A 7 GHz quarter wave is about 4.3 mm long, but the qubit it belongs to is half a millimetre wide. Fold the wire until it fits, without changing its length. The far end touches the ground metal, where the current is largest, so that is the part that runs beside the feed line.</p><div class="lab"><div>${pic('cell', 'The qubit, its folded resonator and the feed line')}<dl class="nums" id="fd"></dl></div><div class="ctl">${['len', 'rows', 'r', 's'].map(k => slide(k, 'f')).join('')}</div></div>${mcHtml(LAYOUT_QUIZ, 'fold')}${cell(0, 'The code works backwards. It adds up everything except the width of a run, and gives the width whatever length is left. The last lines measure the result as a check. Libraries such as gdsfactory and gdstk draw the curve for you, but you still choose these numbers.')}</section>
<section class="band tint"><h2>3. Size the junction</h2><p>A junction is a sandwich about 0.3 µm across. Metal is evaporated at a slant, first from one side and then from the other, past a tiny bridge. The two films meet under the bridge, and that overlap is the junction. A thin oxide is grown between them.</p><div class="lab"><div><div id="sh" data-sch></div><dl class="nums" id="jn"></dl><p class="mute" style="margin:24px 0 12px">The same junction from above. The light patch is the overlap.</p>${pic('junction', 'The two junction fingers between the islands, seen from above')}</div><div class="ctl">${['jw', 'bridge', 'H', 'deg'].map(k => slide(k, 'j')).join('')}<p class="mute">Openings print 0.03 µm larger than drawn. This recipe carries 0.5 µA per µm². Both numbers come from test chips, and differ in every factory.</p></div></div>${mcHtml(LAYOUT_QUIZ, 'junction')}${cell(1, 'It goes from the inductance you want to the current, then the area, then the finger width to draw. Change <code>height</code> by 0.05 and see how much the answer moves. That is why no two junctions come out the same.')}</section>
<section class="band"><h2>4. Pin down stray flux</h2><p>When the chip cools, small whirls of magnetic flux freeze into the metal. If they move, they cost energy. A grid of tiny holes holds them in place. The holes must stay away from the lines, or they change the field there.</p><div class="lab"><div>${pic('cell', 'Flux holes around the qubit and resonator')}<dl class="nums" id="fx"></dl></div><div class="ctl">${['pitch', 'keep'].map(k => slide(k, 'h')).join('')}</div></div>${mcHtml(LAYOUT_QUIZ, 'holes')}</section>
<section class="band tint"><h2>5. Fix it, then save it</h2><p>Every factory runs checks like these before it accepts a file. Change the drawing until all eight pass.</p><div class="studio"><div><div class="row" role="group" aria-label="View"><button data-view="chip">Whole chip</button><button data-view="cell">Qubit and resonator</button><button data-view="junction">Junction</button></div><div style="margin-top:14px">${pic('any', 'Your chip')}</div><h3 id="tot" style="margin-top:28px" aria-live="polite"></h3><div id="tg" style="margin-top:12px"></div></div><div class="ctl">${['len', 'rows', 'r', 's', 'isle', 'jw', 'pitch', 'keep'].map(k => slide(k, 'c')).join('')}<div class="row"><button id="again">Start over</button><button id="good">Show one that works</button></div><button id="save" class="main">Download my chip (.gds)</button><p class="mute" id="saved" aria-live="polite"></p></div></div>
<div class="plan"><div><h3>Look at your file</h3><p><a href="https://www.klayout.de">KLayout</a> is the free program most labs use to open GDS files. Your file has the same four layers as this page.</p></div><div><h3>What is still missing</h3><p>The islands and the space beside the feed line set your capacitances and the linewidth. Only a field solver can turn those shapes into numbers. Then you change the shapes and solve again.</p></div></div>${cell(2, 'This is the whole file format: a list of small records, each with a length, a type and its data. One shape is five records. <code>gdstk.Library().write_gds(...)</code> does the same in one line.')}
<div style="margin-top:36px"><h3>How a layout notebook is arranged</h3><p>Most follow the same order as this page. A settings file holds every size. Small functions draw one part each, and give it <b>ports</b>, which are named ends with a position and a direction. A main cell places the parts by joining port to port, routes the lines to the bond pads, fills in the flux holes and writes the file. To follow one, find the main cell first and read upwards.</p></div>${foot(i)}</section>`;
  const root = page, cvs = [...root.querySelectorAll('canvas.layout')]; let L;
  redraw = () => cvs.forEach(c => drawChip(c, P, L, c.dataset.v === 'any' ? S.view : c.dataset.v, c.dataset.v === 'chip' ? S.on : {}));
  const nums = (id, a) => { $(id).innerHTML = a.map(([p, q]) => `<div><dt>${p}</dt><dd>${q}</dd></div>`).join(''); };
  const sync = () => {
    L = layoutOf(P); const J = junctionOf(P), c = layoutChecks(P, L), n = c.filter(r => r[2]).length;
    root.querySelectorAll('[data-k]').forEach(e => { const v = P[e.dataset.k]; if (+e.value !== v) e.value = v; e.previousElementSibling.textContent = v + e.dataset.u; });
    root.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === S.view));
    nums('fd', [['Frequency of this length', f2(quarter(1) / P.len) + ' GHz'], ['Space it takes', L.ok ? `${Math.round(L.W)} × ${Math.round(L.tall)} µm` : 'Too many runs'], ['Metal between runs', Math.round(L.clear) + ' µm']]);
    $('sh').innerHTML = shadow(P);
    nums('jn', [['Area', J.area.toFixed(3) + ' µm²'], ['Critical current', f1(J.Ic) + ' nA'], ['Inductance', Number.isFinite(J.LJ) ? f1(J.LJ) + ' nH' : 'none']]);
    nums('fx', [['Holes on the chip', L.shapes.trap.length.toLocaleString('en-US')], ['Closest to a line', Number.isFinite(L.nearest) ? Math.floor(L.nearest) + ' µm' : 'none']]);
    $('tot').textContent = n === 8 ? 'All eight checks pass' : `${n} of 8 checks pass`;
    $('tg').innerHTML = c.map(([t, v, ok, fix, k]) => `<div class="t ${ok ? '' : 'no'}"><i aria-label="${ok ? 'pass' : 'fail'}">${ok ? '✓' : '✕'}</i><b>${t}</b><span class="v">${v}</span>${ok ? '' : `<p>${fix} See <a href="#class-${k}">class ${k}</a>.</p>`}</div>`).join('');
    keep(); redraw();
  };
  root.oninput = e => { const k = e.target.dataset.k; if (k) { P[k] = +e.target.value; sync(); } };
  root.querySelectorAll('[data-layer]').forEach(b => { b.onclick = () => { const k = b.dataset.layer; S.on[k] = S.on[k] === false; b.setAttribute('aria-pressed', S.on[k]); redraw(); }; });
  root.querySelectorAll('[data-view]').forEach(b => { b.onclick = () => { S.view = b.dataset.view; sync(); }; });
  $('again').onclick = () => { Object.assign(P, LAYOUT_START); sync(); }; $('good').onclick = () => { Object.assign(P, LAYOUT_ANSWER); sync(); };
  $('save').onclick = () => { const n = layoutChecks(P, L).filter(r => r[2]).length, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([gdsBytes(L.shapes)], { type: 'application/octet-stream' })); a.download = 'my-chip.gds'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $('saved').textContent = n === 8 ? 'Saved as my-chip.gds. All eight checks pass.' : 'Saved as my-chip.gds. Some checks still fail.'; };
  wireMc(root, LAYOUT_QUIZ, 'layout'); wireCells(root); sync(); $('sh').scrollLeft = ($('sh').scrollWidth - $('sh').clientWidth) / 2; // on a phone, start at the junction
}
if (typeof module !== 'undefined') module.exports = { LAYOUT_CODE };
