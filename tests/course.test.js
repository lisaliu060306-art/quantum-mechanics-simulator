// Run with: node --test
const test = require('node:test'), assert = require('node:assert'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
// Load the course files the way the page does, sharing one global scope.
const box = vm.createContext({ console, TextEncoder });
for (const f of ['physics', 'lessons', 'studio', 'lab', 'layout']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../course', f + '.js'), 'utf8'), box);
const X = vm.runInContext('({ ejOf, icOf, transmon, cpwZ, quarter, design, judge, meander, START_DESIGN, GOOD_DESIGN, LESSONS, lcFreq, lineC, lineL, admittance, modes, blackBox, floatModes, floatAdmittance, LAB_START, LAB_ANSWER, LAB_GOALS, LAYOUT_START, LAYOUT_ANSWER, layoutOf, layoutChecks, junctionOf, gdsBytes, smooth })', box);
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `got ${a}, expected ${b}`);

test('a transmon in the EJ >> EC limit follows sqrt(8 EJ EC) - EC', () => {
  const EC = 0.2, EJ = 40, t = X.transmon(EJ, EC);
  near(t.f, Math.sqrt(8 * EJ * EC) - EC, 0.02);
  assert.ok(t.a < -EC && t.a > -1.3 * EC, `anharmonicity ${t.a}`);
});
test('a 10 um strip with 6 um gaps on silicon is close to 50 ohm', () => near(X.cpwZ(10, 6), 50.9, 0.2));
test('the example design passes all nine targets and the starting one does not', () => {
  const count = p => X.judge(p, X.design(p)).filter(r => r[2]).length;
  assert.equal(count(X.GOOD_DESIGN), 9);
  assert.equal(count(X.START_DESIGN), 4);
});
test('identical rails split by about twice their coupling, and give matched readout shifts', () => {
  const d = X.design(X.GOOD_DESIGN);
  near(d.split / (2 * Math.abs(d.g)), 1, 0.05); // the resonator pulls the upper state down a little
  near(d.shiftL / d.shiftH, 1, 0.02);
});
test('the folded resonator is drawn at its true length', () => { for (const L of [3.5, 4.172, 5.5]) near(X.meander(L).len, L * 1000, 1e-6); });
test('every class has three questions with a finite answer', () => {
  assert.equal(X.LESSONS.length, 17);
  for (const l of X.LESSONS) { assert.equal(l.quiz.length, 3); for (const q of l.quiz) assert.ok(Number.isFinite(+q[1]()), q[0]); }
});
test('a quarter-wave resonator and its LC circuit have the same frequency', () => near(X.lcFreq(X.lineL(7), X.lineC(7)), 7, 1e-9));
test('the admittance crosses zero at each mode, and its slope gives the phase swing', () => {
  const p = { LJ: 10, C: 85, Cg: 8, fr: 7, Cc: 4 };
  for (const m of X.modes(p)) {
    near(X.admittance(p, m.f), 0, 1e-6);
    const d = 1e-6, slope = (X.admittance(p, m.f + d) - X.admittance(p, m.f - d)) * 1e-3 / (2 * d * 2 * Math.PI * 1e9);
    near(Math.sqrt(4 * Math.PI * 1.602176634e-19 ** 2 / 6.62607015e-34 * 2 / (2 * Math.PI * m.f * 1e9 * slope)) / m.phi, 1, 1e-4);
  }
});
test('the black-box method agrees with the exact transmon when the resonator is removed', () => {
  const b = X.blackBox({ LJ: 10, C: 85, Cg: 1e-4, fr: 7, Cc: 4 }, 14, 14, 2), t = X.transmon(163.4615 / 10, 19.3702 / 85);
  near(b.fq, t.f, 0.002); near(b.anh, t.a, 0.003);
});
test('a floating qubit gives the levels of an independent NumPy calculation', () => {
  const p = { LJ: 12, CJ: 125, C1: 75, C2: 75, Cg: 20, fr: 6.25, Cc: 5, half: false }, b = X.blackBox(p, 10, 12, 5);
  near(b.fq, 3.43506, 1e-3); near(b.fr, 6.08518, 1e-3); near(b.anh * 1000, -125.857, 0.3); near(b.chi * 1000, -0.32604, 0.003); near(b.r.kappa, 0.6887, 0.002);
  for (const m of X.floatModes(p)) near(X.floatAdmittance(p, m.f), 0, 1e-6);
});
test('the circuit lab starts with no goal met, and its answer meets all three', () => {
  const met = p => X.LAB_GOALS.filter(g => Math.abs(g[3](X.blackBox(p, 8, 10, 3)) / g[2] - 1) < 0.05).length;
  assert.equal(met(X.LAB_START), 0); assert.equal(met({ ...X.LAB_START, ...X.LAB_ANSWER }), 3);
});
test('the layout answer passes all eight checks and the starting chip fails all eight', () => {
  const pass = p => X.layoutChecks(p, X.layoutOf(p)).filter(r => r[2]).length;
  assert.equal(pass(X.LAYOUT_ANSWER), 8); assert.equal(pass(X.LAYOUT_START), 0);
});
test('the resonator in the layout has the length that was asked for', () => {
  const { path } = X.layoutOf(X.LAYOUT_ANSWER); let sum = 60; // the first 60 um stand inside the pocket
  for (let i = 1; i < path.length; i++) sum += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  near(sum, 4300, 5);
});
test('a junction under a 0.5 um bridge at 25 degrees comes out near 9 nH', () => near(X.junctionOf(X.LAYOUT_ANSWER).LJ, 9, 0.2));
test('the GDS file is made of whole records and ends properly', () => {
  const L = X.layoutOf(X.LAYOUT_ANSWER), b = X.gdsBytes({ etch: L.shapes.etch }), v = new DataView(b.buffer); let at = 0, shapes = 0, last;
  while (at < b.length) { const n = v.getUint16(at); assert.ok(n >= 4 && n % 2 === 0); last = v.getUint16(at + 2); if (last === 0x0800) shapes++; at += n; }
  assert.equal(at, b.length); assert.equal(last, 0x0400); assert.equal(shapes, L.shapes.etch.length);
});
