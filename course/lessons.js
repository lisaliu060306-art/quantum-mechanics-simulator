'use strict';
// Every class: a goal, the idea, a lab (controls, numbers, chart), a code cell, a task with a solution, and questions with checked answers.
// Controls are [id, label, min, max, step, start, unit]. Chart drawing is in app.js. The code cells are run by the notebook build, which saves what they print in outputs.js.
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), f3 = v => v.toFixed(3), pct = v => (v * 100).toFixed(v < 0.01 ? 3 : 1) + '%';
const arr = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const LESSONS = [
{ part: 'The language of quantum', title: 'Waves and complex numbers', goal: 'Add two waves with arrows, and turn an arrow into a probability.',
  idea: ['Quantum mechanics keeps track of <b>amplitudes</b>. An amplitude is an arrow with a length and an angle. The angle is called the <b>phase</b>.', 'A complex number is a neat way to write that arrow: <code>x + iy</code>, or length and angle as <code>r·e<sup>iθ</sup></code>. When something can happen in two ways, you add the two arrows first. Then you square the length of the total to get the <b>probability</b>.', 'That order is the whole trick. Arrows that point the same way build up, and arrows that point opposite ways cancel.'],
  controls: [['ph', 'Phase between the two paths', 0, 360, 5, 60, '°'], ['r', 'Strength of the second path', 0, 1, 0.05, 1, '']],
  out: s => { const x = (1 + s.r * Math.cos(s.ph * PI / 180)) / 2, y = s.r * Math.sin(s.ph * PI / 180) / 2; return [['Total arrow', `${f2(x)} + ${f2(y)}i`], ['Probability', f3(x * x + y * y)]]; },
  chart: s => ({ x: [0, 360], y: [0, 1], xl: 'phase between the paths, degrees', yl: 'probability', lines: [{ c: '--blue', n: 'probability', p: arr(181, t => [t * 360, (1 + s.r ** 2 + 2 * s.r * Math.cos(t * 2 * PI)) / 4]) }], at: s.ph, arrows: [[0.5, 0], [s.r / 2 * Math.cos(s.ph * PI / 180), s.r / 2 * Math.sin(s.ph * PI / 180)]] }),
  note: 'Each path has amplitude ½ at full strength. The small arrows in the corner are the two paths and their sum.',
  code: `import numpy as np

a = 0.5                                  # first path
b = 0.5 * np.exp(1j * np.pi/3)           # second path, 60 degrees ahead
total = a + b
print("total amplitude:", np.round(total, 3))
print("probability:    ", round(abs(total)**2, 3))`,
  explain: 'Python writes i as <code>1j</code>. <code>abs()</code> gives the length of the arrow, and <code>**2</code> squares it. Angles are in radians, so 60° is <code>np.pi/3</code>.',
  task: 'Set the second path to 180° and print the probability. Then find the phase that gives exactly 0.5.',
  sol: `for deg in [180, 90]:
    total = 0.5 + 0.5*np.exp(1j*np.radians(deg))
    print(deg, "degrees:", round(abs(total)**2, 3))`,
  quiz: [['What is the squared length of the arrow 3 + 4i?', () => 25, 0, '3² + 4² = 25. The length itself is 5.'], ['Two paths of amplitude ½ each arrive 180° apart. What is the probability?', () => 0, 0.001, 'The arrows cancel completely.'], ['The same two paths arrive 90° apart. What is the probability?', () => 0.5, 0.005, '|½ + ½i|² = ¼ + ¼.']] },

{ part: 'The language of quantum', title: 'Qubits and measurement', goal: 'Read a qubit state, and predict what many measurements will show.',
  idea: ['A <b>qubit</b> has two basic states, written |0⟩ and |1⟩. Its full state is two amplitudes, one for each. The squared lengths must add to 1, because something has to happen.', 'You never see the amplitudes. A measurement gives 0 or 1, and the state becomes that answer. To learn the probabilities you prepare the same state many times and count. Each repeat is called a <b>shot</b>.', 'Every state of one qubit is a point on the Bloch sphere. The angle down from the top sets the odds. The angle around it is the phase, which a plain measurement cannot see.'],
  controls: [['th', 'Angle down from |0⟩', 0, 180, 5, 60, '°'], ['N', 'Shots', 10, 1000, 10, 100, '']],
  out: s => { const p = Math.sin(s.th * PI / 360) ** 2; return [['Chance of 1', pct(p)], ['Typical counting error', '± ' + pct(Math.sqrt(p * (1 - p) / s.N))]]; },
  chart: s => { const p = Math.sin(s.th * PI / 360) ** 2; let k = 0, r = 12345; const run = []; for (let i = 1; i <= s.N; i++) { r = (r * 16807) % 2147483647; k += r / 2147483647 < p; run.push([i, k / i]); } return { x: [1, s.N], y: [0, 1], xl: 'shots so far', yl: 'share that gave 1', lines: [{ c: '--mute', dash: 1, n: 'true chance', p: [[1, p], [s.N, p]] }, { c: '--red', n: 'counted so far', p: run }] }; },
  note: 'The counted share wanders toward the true chance. Four times the shots halves the error.',
  code: `rng = np.random.default_rng(1)
theta = np.radians(60)
state = np.array([np.cos(theta/2), np.sin(theta/2)])   # amplitudes of 0 and 1
p1 = abs(state[1])**2

shots = rng.random(100) < p1
print("chance of 1:       ", round(p1, 3))
print("counted in 100:    ", shots.sum())`,
  explain: '<code>rng.random(100) &lt; p1</code> makes 100 random numbers and marks each one True with chance <code>p1</code>. <code>.sum()</code> counts the True values.',
  task: 'Repeat the count with 100, 1,000 and 10,000 shots. Does the share settle near 0.25?',
  sol: `for n in [100, 1000, 10000]:
    print(n, "shots:", (rng.random(n) < p1).mean())`,
  quiz: [['The amplitude of |0⟩ is 0.6. What is the chance of measuring 1?', () => 0.64, 0.003, '1 − 0.6² = 0.64.'], ['The state points 90° down from the top. What is the chance of 1?', () => 0.5, 0.003, 'On the equator both answers are equally likely.'], ['The true chance is 0.5 and you take 400 shots. What is the typical counting error, as a decimal?', () => 0.025, 0.001, '√(0.5 × 0.5 / 400) = 0.025.']] },

{ part: 'The language of quantum', title: 'Gates are matrices', goal: 'Apply gates with matrix multiplication, and join two qubits.',
  idea: ['A <b>gate</b> turns one state into another. On paper it is a 2×2 table of numbers called a matrix. Applying a gate means multiplying the matrix by the state.', 'X swaps 0 and 1. Z flips the sign of the |1⟩ amplitude, which changes only the phase. H makes an equal superposition, and a second H undoes it.', 'Phase becomes visible when you put it between two H gates. That sandwich is how labs measure qubit frequencies, and it is called a Ramsey experiment. Two qubits need four amplitudes, three need eight, and <i>n</i> need 2<sup>n</sup>.'],
  controls: [['ph', 'Phase added between two H gates', 0, 360, 5, 90, '°']],
  out: s => [['Chance of 1 at the end', pct(Math.sin(s.ph * PI / 360) ** 2)], ['Chance of 1 in the middle', '50.0%']],
  chart: s => ({ x: [0, 360], y: [0, 1], xl: 'phase added in the middle, degrees', yl: 'chance of 1', lines: [{ c: '--blue', n: 'after the last H', p: arr(181, t => [t * 360, Math.sin(t * PI) ** 2]) }, { c: '--mute', dash: 1, n: 'before it', p: [[0, 0.5], [360, 0.5]] }], at: s.ph }),
  note: 'Before the last H, a measurement shows 50/50 whatever the phase is. The last H turns phase into odds.',
  code: `X = np.array([[0, 1], [1, 0]])
Z = np.array([[1, 0], [0, -1]])
H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)
zero = np.array([1, 0])

print("X on 0:     ", X @ zero)
print("H, Z, H on 0:", np.round(H @ Z @ H @ zero, 3))
two = np.kron(zero, H @ zero)            # qubit 1 is 0, qubit 2 is in both
print("two qubits: ", np.round(two, 3))`,
  explain: '<code>@</code> multiplies matrices. Read a chain from right to left: the gate nearest the state acts first. <code>np.kron</code> joins two qubits into one state with four amplitudes, in the order 00, 01, 10, 11.',
  task: 'Build a CNOT matrix, which flips the second qubit when the first is 1. Apply it after H on the first qubit to make an entangled pair.',
  sol: `CNOT = np.array([[1,0,0,0],[0,1,0,0],[0,0,0,1],[0,0,1,0]])
bell = CNOT @ np.kron(H @ zero, zero)
print("amplitudes of 00, 01, 10, 11:", np.round(bell, 3))`,
  quiz: [['How many amplitudes describe 5 qubits?', () => 32, 0, '2⁵ = 32.'], ['Start in 0 and apply H, then Z, then H. What is the chance of 1?', () => 1, 0.001, 'H Z H is the same as X.'], ['A quarter turn about X is applied twice to 0. What is the chance of 1?', () => 1, 0.001, 'Two quarter turns make a half turn, which is X.']] },

{ part: 'The language of quantum', title: 'Energy makes states move', goal: 'Drive a qubit between its levels, and see why chips must be so cold.',
  idea: ['The <b>Hamiltonian</b> is the energy of a system written as a matrix. It sets how the state changes in time. A state with a definite energy only turns its phase, at the frequency f = E/h.', 'To move a qubit from 0 to 1, shake it at its own frequency. The odds then swing back and forth, which is a <b>Rabi oscillation</b>. Shake it off-frequency and the swing is faster but never complete.', 'Heat also shakes a qubit. At temperature T, the chance of finding it excited is about e<sup>−hf/kT</sup>. That is why these chips sit near 0.02 K.'],
  controls: [['O', 'Drive strength', 1, 50, 1, 10, ' MHz'], ['d', 'Drive off by', 0, 50, 1, 0, ' MHz'], ['f', 'Qubit frequency', 1, 10, 0.1, 5, ' GHz'], ['T', 'Temperature', 10, 300, 5, 20, ' mK']],
  out: s => { const W = Math.hypot(s.O, s.d); return [['Highest chance of 1', pct(s.O ** 2 / W ** 2)], ['Time for a full flip', s.d ? 'never complete' : f1(500 / s.O) + ' ns'], ['Excited by heat', therm(s.f, s.T) < 1e-6 ? therm(s.f, s.T).toExponential(1) : pct(therm(s.f, s.T))]]; },
  chart: s => { const W = Math.hypot(s.O, s.d); return { x: [0, 200], y: [0, 1], xl: 'time, ns', yl: 'chance of 1', lines: [{ c: '--blue', n: 'chance of 1', p: arr(401, t => [t * 200, s.O ** 2 / W ** 2 * Math.sin(PI * W * t * 0.2) ** 2]) }] }; },
  note: 'Drive strength is the Rabi frequency: 10 MHz means ten full swings per microsecond.',
  code: `def expm(M):                             # e to the power -iHt, when M = -iHt
    E, V = np.linalg.eigh(1j*M)
    return V @ np.diag(np.exp(-1j*E)) @ V.conj().T

rabi, detuning = 10e-3, 0.0              # GHz, so time is in ns
Hd = 2*np.pi * np.array([[0, rabi/2], [rabi/2, detuning]])
for t in [0, 25, 50]:
    psi = expm(-1j*Hd*t) @ zero
    print(t, "ns, chance of 1:", round(abs(psi[1])**2, 3))

h, k = 6.626e-34, 1.381e-23
print("heat excites a 5 GHz qubit at 20 mK with chance",
      f"{np.exp(-h*5e9/(k*0.02)):.1e}")`,
  explain: '<code>expm(-1j*H*t)</code> is the exact answer when H does not change. It splits the state into energy levels and turns each one’s phase. SciPy has a ready-made <code>expm</code>. Keep the units together: GHz with ns, or MHz with µs.',
  task: 'Set the detuning equal to the drive strength. What is the highest chance of 1 over 200 ns?',
  sol: `Hd = 2*np.pi * np.array([[0, rabi/2], [rabi/2, rabi]])
best = max(abs((expm(-1j*Hd*t) @ zero)[1])**2 for t in np.linspace(0, 200, 401))
print("highest chance of 1:", round(best, 3))`,
  quiz: [['The drive strength is 25 MHz, on frequency. How many ns does a full flip take?', () => 20, 0.1, 'Half a period: 1 / (2 × 0.025 GHz) = 20 ns.'], ['The drive is off by exactly its own strength. What is the highest chance of 1?', () => 0.5, 0.005, 'Ω² / (Ω² + Δ²) = ½.'], ['At 5 GHz, hf/k is 0.24 K. About what is hf/kT at 40 mK?', () => 6, 0.1, '0.24 / 0.04 = 6, so the excited share is about e⁻⁶ = 0.25%.']] },

{ part: 'Building a qubit', title: 'The LC circuit', goal: 'Choose L and C to set a frequency, and see why this circuit is not a qubit.',
  idea: ['A capacitor stores energy in electric field. An inductor stores it in magnetic field. Join them and energy swings between the two at f = 1/(2π√(LC)).', 'In a superconductor at low temperature this swinging is quantum. The energy comes in equal steps of hf, and each step is one <b>photon</b> in the circuit. Even with no photons, a small voltage wobble remains. It is called the zero-point voltage, and it is what couples parts of a chip.', 'Equal steps are the problem. A drive that moves 0 to 1 also moves 1 to 2, 2 to 3 and so on. A qubit needs unequal steps.'],
  controls: [['L', 'Inductance', 1, 30, 0.1, 10, ' nH'], ['C', 'Capacitance', 20, 500, 1, 100, ' fF']],
  out: s => [['Frequency', f2(lcFreq(s.L, s.C)) + ' GHz'], ['Impedance √(L/C)', Math.round(Math.sqrt(s.L * 1e-9 / (s.C * 1e-15))) + ' Ω'], ['Zero-point voltage', f1(lcVzpf(s.L, s.C)) + ' µV']],
  chart: s => { const f = lcFreq(s.L, s.C), X = 3.4; return { x: [-X, X], y: [0, 5.6], xl: 'magnetic flux in the inductor, scaled', yl: 'energy, in steps of hf', lines: [{ c: '--mute', n: 'stored energy', p: arr(121, t => { const x = -X + 2 * X * t; return [x, x * x / 2]; }) }, ...[0, 1, 2, 3, 4].map(n => ({ c: '--blue', n: n ? '' : 'levels', p: [[-Math.sqrt(2 * n + 1), n + 0.5], [Math.sqrt(2 * n + 1), n + 0.5]], tag: n < 4 ? '' : `every step is ${f2(f)} GHz` }))] }; },
  note: 'The ladder is always evenly spaced. L and C only change the size of the step.',
  code: `L, C = 10e-9, 100e-15                    # 10 nH and 100 fF
f = 1/(2*np.pi*np.sqrt(L*C))
print("frequency:", round(f/1e9, 3), "GHz")

n = 5                                    # keep five levels
a = np.diag(np.sqrt(np.arange(1, n)), 1) # removes one photon
H_lc = f/1e9 * (a.T @ a + np.eye(n)/2)
print("levels:", np.round(np.linalg.eigvalsh(H_lc), 2))
print("steps: ", np.round(np.diff(np.linalg.eigvalsh(H_lc)), 2))`,
  explain: '<code>a</code> is the lowering operator. In QuTiP it is <code>destroy(5)</code>. <code>np.linalg.eigvalsh</code> finds the energy levels, and <code>np.diff</code> gives the steps between them.',
  task: 'What inductance puts a 100 fF circuit at 5 GHz?',
  sol: `target = 5e9
print("L =", round(1/((2*np.pi*target)**2 * C) * 1e9, 2), "nH")`,
  quiz: [['L = 10 nH and C = 100 fF. What is the frequency in GHz?', () => lcFreq(10, 100), 0.02, '1/(2π√(10⁻⁸ × 10⁻¹³)) = 5.03 GHz.'], ['You make C four times larger. By what factor does the frequency change?', () => 0.5, 0.001, 'Frequency goes as 1/√C.'], ['The step from 0 to 1 is 5 GHz. What is the step from 1 to 2, in GHz?', () => 5, 0.001, 'All steps are equal in an LC circuit.']] },

{ part: 'Building a qubit', title: 'The Josephson junction', goal: 'Turn a junction’s resistance into its energy and inductance.',
  idea: ['A <b>Josephson junction</b> is two superconductors with a barrier about a nanometre thick between them. Pairs of electrons tunnel through it, as in the <a href="../tunneling/index.html">tunneling lab</a>.', 'The current follows the sine of the phase φ across the junction: I = I<sub>c</sub> sin φ. The stored energy is −E<sub>J</sub> cos φ. A junction therefore acts as an inductor that changes with the current through it.', 'You cannot measure I<sub>c</sub> easily on a warm wafer, but you can measure resistance. For aluminium at low temperature, I<sub>c</sub> ≈ π × 180 µV / (2R). Every chip team uses this link to predict frequencies.'],
  controls: [['R', 'Resistance when warm', 3, 20, 0.1, 8.5, ' kΩ']],
  out: s => [['Critical current', f1(icOf(s.R)) + ' nA'], ['Energy E<sub>J</sub>/h', f1(ejOf(icOf(s.R))) + ' GHz'], ['Inductance at rest', f1(ljOf(icOf(s.R))) + ' nH']],
  chart: s => { const E = ejOf(icOf(s.R)); return { x: [-4, 4], y: [0, 80], xl: 'phase across the junction, radians', yl: 'energy, GHz', lines: [{ c: '--mute', dash: 1, n: 'plain inductor', p: arr(121, t => { const x = -4 + 8 * t; return [x, E * x * x / 2]; }) }, { c: '--blue', n: 'junction', p: arr(121, t => { const x = -4 + 8 * t; return [x, E * (1 - Math.cos(x))]; }) }] }; },
  note: 'Near the bottom the two curves agree. Higher up, the junction’s curve bends over, and that bend is what makes the steps unequal.',
  code: `e, h = 1.602e-19, 6.626e-34
phi0 = h/(2*e)                           # flux quantum

def critical_current(R):                 # aluminium, 180 microvolt gap
    return np.pi * 180e-6 / (2*R)

Ic = critical_current(8500)
EJ = Ic*phi0/(2*np.pi)/h/1e9             # GHz
print("Ic =", round(Ic*1e9, 1), "nA")
print("EJ/h =", round(EJ, 2), "GHz")
print("LJ =", round(phi0/(2*np.pi*Ic)*1e9, 2), "nH")`,
  explain: '<code>def</code> makes your own function, so you can reuse the formula with another resistance. The numbers <code>1e9</code> convert amps to nanoamps and hertz to gigahertz.',
  task: 'A larger junction has less resistance. Print E<sub>J</sub> for 6, 8 and 10 kΩ.',
  sol: `for R in [6, 8, 10]:
    print(R, "kOhm: EJ/h =", round(critical_current(R*1e3)*phi0/(2*np.pi)/h/1e9, 2), "GHz")`,
  quiz: [['A junction has 10 kΩ of resistance. What is its critical current in nA?', () => icOf(10), 0.3, 'π × 180 µV / (2 × 10 kΩ) = 28.3 nA.'], ['You double the junction’s area, which halves its resistance. By what factor does E_J grow?', () => 2, 0.001, 'E_J is proportional to I_c, which goes as 1/R.'], ['A junction has I_c = 30 nA. What is its inductance in nH? (329 divided by the current in nA)', () => ljOf(30), 0.2, '329 / 30 = 11 nH.']] },

{ part: 'Building a qubit', title: 'The transmon', goal: 'Pick a capacitor and a junction that make a good qubit.',
  idea: ['Replace the inductor of an LC circuit with a junction and you get a <b>transmon</b>, the most common superconducting qubit. Two energies describe it: E<sub>J</sub> from the junction and E<sub>C</sub> = e²/2C from the capacitor.', 'Its frequency is close to √(8E<sub>J</sub>E<sub>C</sub>) − E<sub>C</sub>. The step from 1 to 2 is smaller than the step from 0 to 1 by about E<sub>C</sub>. That difference is the <b>anharmonicity</b>, and it lets you drive 0 to 1 alone.', 'Stray charges near the chip shift the levels. A large E<sub>J</sub>/E<sub>C</sub> makes that shift vanish very quickly, while the anharmonicity shrinks only slowly. Most transmons use a ratio between 50 and 100.'],
  controls: [['R', 'Junction resistance', 3, 60, 0.1, 8.5, ' kΩ'], ['C', 'Total capacitance', 20, 200, 1, 85, ' fF']],
  out: s => { const J = ejOf(icOf(s.R)), E = ecOf(s.C), t = transmon(J, E), h = transmon(J, E, 0.5), w = Math.abs(t.f - h.f) * 1e6; return [['E<sub>J</sub>/E<sub>C</sub>', f1(J / E)], ['Frequency', f2(t.f) + ' GHz'], ['Anharmonicity', Math.round(t.a * 1000) + ' MHz'], ['Shift from stray charge', w > 1000 ? f1(w / 1000) + ' MHz' : w < 0.1 ? 'under 0.1 kHz' : f1(w) + ' kHz']]; },
  chart: s => { const J = ejOf(icOf(s.R)), E = ecOf(s.C), G = arr(41, t => t * 2 - 1), L = G.map(g => transmon(J, E, g, 7).E), b = Math.min(...L.map(l => l[0])), hi = Math.max(...L.map(l => l[3])) - b; return { x: [-1, 1], y: [0, hi * 1.08], xl: 'stray charge, in electron pairs', yl: 'energy, GHz', lines: [0, 1, 2, 3].map(k => ({ c: k > 1 ? '--mute' : '--blue', n: '', tag: 'level ' + k, p: G.map((g, i) => [g, L[i][k] - b]) })) }; },
  note: 'Raise the resistance to see the levels turn wavy. A wavy level means stray charge changes your qubit’s frequency.',
  code: `def transmon(EJ, EC, ng=0.0, N=12):
    n = np.arange(-N, N+1)               # electron pairs on the island
    H = np.diag(4*EC*(n - ng)**2) - EJ/2*(np.eye(2*N+1, k=1) + np.eye(2*N+1, k=-1))
    return np.linalg.eigvalsh(H)

EC = e**2/(2*85e-15)/h/1e9               # 85 fF
E = transmon(EJ, EC)
f01, f12 = E[1]-E[0], E[2]-E[1]
print("EC/h =", round(EC, 3), "GHz,  EJ/EC =", round(EJ/EC, 1))
print("f01 =", round(f01, 3), "GHz,  anharmonicity =", round((f12-f01)*1e3), "MHz")
print("quick formula:", round(np.sqrt(8*EJ*EC) - EC, 3), "GHz")`,
  explain: 'The matrix counts electron pairs that have crossed the junction. The diagonal is charging energy, and the off-diagonal terms move one pair. <code>np.eye(n, k=1)</code> puts ones just above the diagonal.',
  task: 'Find the capacitance, between 60 and 120 fF, that brings the frequency closest to 5.0 GHz with this junction.',
  sol: `best = min(range(60, 121), key=lambda c: abs(np.diff(transmon(EJ, e**2/(2*c*1e-15)/h/1e9))[0] - 5.0))
print("best capacitance:", best, "fF")`,
  quiz: [['A transmon has 100 fF in total. What is E_C/h in MHz? (19,370 divided by the capacitance in fF)', () => 193.7, 1, '19,370 / 100 = 194 MHz.'], ['E_J/h = 20 GHz and E_C/h = 0.2 GHz. What does the quick formula give, in GHz?', () => Math.sqrt(32) - 0.2, 0.02, '√(8 × 20 × 0.2) − 0.2 = 5.46 GHz.'], ['The 0–1 step is 5.00 GHz and the anharmonicity is −250 MHz. What is the 1–2 step in GHz?', () => 4.75, 0.005, '5.00 − 0.25.']] },

{ part: 'Building a qubit', title: 'Tuning with a magnet', goal: 'Tune a qubit with flux, and find where noise hurts least.',
  idea: ['Put two junctions side by side in a small loop, called a <b>SQUID</b>. Magnetic flux through the loop lowers their joint E<sub>J</sub>, so you can tune the qubit after the chip is made.', 'The price is noise. Flux always wobbles a little, and where the curve is steep the frequency wobbles with it. At the top the curve is flat, so noise barely matters. That point is called the <b>sweet spot</b>.', 'Making the two junctions unequal narrows the tuning range and flattens the curve everywhere.'],
  controls: [['x', 'Flux through the loop', 0, 0.5, 0.005, 0.2, ' Φ₀'], ['as', 'Junction asymmetry', 0, 0.9, 0.05, 0, ''], ['s', 'Slow flux noise', 1, 50, 1, 10, ' µΦ₀']],
  out: s => { const F = x => transmon(squid(16.5, x, s.as), 0.22, 0, 8).f, k = Math.abs(F(s.x + 1e-3) - F(s.x - 1e-3)) / 2e-3, w = k * s.s * 1e-6; return [['Frequency', f2(F(s.x)) + ' GHz'], ['Slope', f2(k) + ' GHz per Φ₀'], ['Phase memory from this noise', w < 1e-7 ? 'over 1 ms' : f1(Math.SQRT2 / (2 * PI * w) / 1000) + ' µs']]; },
  chart: s => ({ x: [0, 0.5], y: [0, 6], xl: 'flux through the loop, in flux quanta', yl: 'frequency, GHz', lines: [{ c: '--blue', n: 'qubit frequency', p: arr(61, t => [t / 2, transmon(squid(16.5, t / 2, s.as), 0.22, 0, 8).f]) }], at: s.x }),
  note: 'The phase memory counts slow flux noise only, to first order. At the sweet spot other noise takes over.',
  code: `def squid(EJmax, flux, d=0.0):
    return EJmax*np.sqrt(np.cos(np.pi*flux)**2 + d**2*np.sin(np.pi*flux)**2)

def f01_at(flux):
    return np.diff(transmon(squid(16.5, flux), 0.22))[0]

for x in [0.0, 0.1, 0.2, 0.3]:
    slope = (f01_at(x+1e-4) - f01_at(x-1e-4))/2e-4
    print(f"flux {x:.1f}: {f01_at(x):.3f} GHz, slope {slope:6.2f} GHz per flux quantum")`,
  explain: 'The slope is worked out by stepping a tiny amount to each side. In an f-string, <code>{slope:6.2f}</code> prints two decimals in a space six characters wide.',
  task: 'Two transmons come out at 5.16 and 5.0 GHz. At what flux does the first one, with E<sub>J</sub> = 16.5 GHz and E<sub>C</sub> = 0.22 GHz, reach 5.0 GHz?',
  sol: `grid = np.linspace(0, 0.4, 4001)
best = grid[np.argmin([abs(f01_at(x) - 5.0) for x in grid])]
print("starts at", round(f01_at(0), 3), "GHz, reaches 5.0 GHz at flux", round(best, 3))`,
  quiz: [['Both junctions are equal. At what flux, in flux quanta, does E_J fall to zero?', () => 0.5, 0.001, 'cos(π/2) = 0.'], ['The flux is one third of a flux quantum and the junctions are equal. What share of E_J is left?', () => 0.5, 0.005, 'cos(π/3) = ½.'], ['The slope at the top of the curve, in GHz per flux quantum?', () => 0, 0.001, 'It is flat, which is why it is the sweet spot.']] },

{ part: 'Connecting the parts', title: 'Coupling two qubits', goal: 'Set how fast two qubits trade energy.',
  idea: ['Place two transmons near each other and a small capacitance links them. A photon in one can hop to the other. The hopping rate is the <b>coupling</b> g, and a full swap takes 1/(4g).', 'With both qubits at the same frequency, the two shared states sit 2g apart. As you tune one past the other, the levels bend away and never cross. This <b>avoided crossing</b> is how labs measure g.', 'The hopping matters only when the qubits are close in frequency. Tune them far apart and they mostly ignore each other.'],
  controls: [['Cc', 'Coupling capacitor', 0.1, 8, 0.1, 3, ' fF'], ['R', 'Second qubit’s junction', 7, 10.5, 0.05, 8.5, ' kΩ']],
  out: s => { const q = pair(84, 84, s.Cc, icOf(8.5), icOf(s.R)), d = q.A.f - q.B.f; return [['Coupling g', f1(q.g * 1000) + ' MHz'], ['Apart by', f1(Math.abs(d) * 1000) + ' MHz'], ['Full swap when in tune', f1(1 / (4 * q.g)) + ' ns'], ['Most that can swap now', pct(4 * q.g ** 2 / (4 * q.g ** 2 + d * d))]]; },
  chart: s => { const R = arr(41, t => 7 + 3.5 * t), Q = R.map(r => pair(84, 84, s.Cc, icOf(8.5), icOf(r))), up = q => (q.A.f + q.B.f) / 2 + Math.hypot(q.A.f - q.B.f, 2 * q.g) / 2, dn = q => (q.A.f + q.B.f) / 2 - Math.hypot(q.A.f - q.B.f, 2 * q.g) / 2; return { x: [7, 10.5], y: [4.4, 6.1], xl: 'second qubit’s junction resistance, kΩ', yl: 'frequency, GHz', lines: [{ c: '--mute', dash: 1, n: 'without hopping', p: Q.map((q, i) => [R[i], q.A.f]) }, { c: '--mute', dash: 1, n: '', p: Q.map((q, i) => [R[i], q.B.f]) }, { c: '--blue', n: 'with hopping', p: Q.map((q, i) => [R[i], up(q)]) }, { c: '--blue', n: '', p: Q.map((q, i) => [R[i], dn(q)]) }], at: s.R }; },
  note: 'g comes from the full capacitance matrix of the two islands, not a shortcut formula.',
  code: `Cg, Cc = 84e-15, 3e-15                   # to ground, and between the islands
Cmat = np.array([[Cg+Cc, -Cc], [-Cc, Cg+Cc]])
EC_mat = e**2/2 * np.linalg.inv(Cmat) / h / 1e9    # GHz
print("EC matrix:\\n", np.round(EC_mat, 4))

EC1, EC12 = EC_mat[0, 0], EC_mat[0, 1]
n01 = (EJ/(32*EC1))**0.25                # size of the charge wobble, large EJ/EC
g = 8*EC12*n01**2
print("g =", round(g*1e3, 1), "MHz,  swap =", round(1/(4*g), 2), "ns")`,
  explain: 'Real chips have many islands, and a field solver gives you this capacitance matrix. <code>np.linalg.inv</code> inverts it, and the off-diagonal part is the coupling.',
  task: 'The simple estimate is g ≈ f·C<sub>c</sub> / (2C). Compare it with the matrix answer for 5.2 GHz.',
  sol: `print("simple estimate:", round(5.2*Cc/(2*(Cg+Cc))*1e3, 1), "MHz")`,
  quiz: [['g = 50 MHz. How many ns does a full swap take?', () => 5, 0.02, '1/(4 × 0.05 GHz) = 5 ns.'], ['Two qubits in tune show levels 60 MHz apart. What is g in MHz?', () => 30, 0.1, 'The gap at the crossing is 2g.'], ['The qubits are 2g apart in frequency. What is the largest share that can swap?', () => 0.5, 0.005, '4g² / (4g² + 4g²) = ½.']] },

{ part: 'Connecting the parts', title: 'Microwave wires', goal: 'Draw a wire with the right impedance and a resonator with the right length.',
  idea: ['Signals on the chip travel along a <b>coplanar waveguide</b>: a thin metal strip with a gap on each side and ground beyond. Think of it as a flattened cable.', 'Outside equipment expects 50 Ω. The ratio of strip to gap sets the impedance, so scaling both together changes nothing. A mismatch makes signals bounce back.', 'Short one end of a wire to ground, leave the other open, and it rings like an organ pipe when its length is a quarter of a wavelength. That is the standard readout <b>resonator</b>. It is several millimetres long, so designers fold it into a meander.'],
  controls: [['w', 'Strip width', 2, 30, 0.5, 10, ' µm'], ['g', 'Gap on each side', 1, 20, 0.5, 6, ' µm'], ['f', 'Resonator frequency', 4, 9, 0.05, 7, ' GHz']],
  out: s => [['Impedance', f1(cpwZ(s.w, s.g)) + ' Ω'], ['Bounced back at a 50 Ω joint', pct(((cpwZ(s.w, s.g) - 50) / (cpwZ(s.w, s.g) + 50)) ** 2)], ['Resonator length', f2(quarter(s.f)) + ' mm']],
  chart: s => ({ x: [1, 20], y: [20, 100], xl: 'gap, µm', yl: 'impedance, Ω', lines: [{ c: '--mute', dash: 1, n: '50 Ω', p: [[1, 50], [20, 50]] }, { c: '--blue', n: 'this strip width', p: arr(80, t => [1 + 19 * t, cpwZ(s.w, 1 + 19 * t)]) }], at: s.g }),
  note: 'For thick silicon at low temperature and very thin metal. Real films add a little inductance and lower the frequency slightly.',
  code: `def mean(a, b):                          # average two ways until they meet
    for _ in range(12):
        a, b = (a + b)/2, np.sqrt(a*b)
    return a

def cpw_impedance(w, s, eps=11.45):      # silicon when cold
    k = w/(w + 2*s)
    return 30*np.pi/np.sqrt((1+eps)/2) * mean(1, np.sqrt(1-k**2))/mean(1, k)

def quarter_wave(f, eps=11.45):          # f in GHz, length in mm
    return 299.792458/np.sqrt((1+eps)/2)/(4*f)

print("10 um strip, 6 um gap:", round(cpw_impedance(10, 6), 1), "ohm")
print("7 GHz resonator:", round(quarter_wave(7.0), 3), "mm")`,
  explain: 'The fields of this shape need a special function called an elliptic integral. <code>mean</code> finds it by averaging. SciPy calls it <code>ellipk</code>, and wants k² where books write k. The field lives half in silicon and half in vacuum, so the effective value is the average, (1 + 11.45)/2.',
  task: 'Find the gap that gives 50 Ω with a 15 µm strip.',
  sol: `gaps = np.linspace(2, 20, 1801)
print("gap:", round(gaps[np.argmin(abs(cpw_impedance(15, gaps) - 50))], 2), "um")`,
  quiz: [['What length, in mm, gives a 6 GHz quarter-wave resonator on this silicon?', () => quarter(6), 0.03, 'The 7 GHz one is 4.29 mm. Multiply by 7/6.'], ['You double both the strip width and the gap. By what factor does the impedance change?', () => 1, 0.001, 'Only the ratio matters.'], ['A resonator came out at 6.9 GHz and you wanted 7.0. By what percentage must it get shorter?', () => 1.43, 0.06, 'Length goes as 1/f: 6.9/7.0 = 0.9857.']] },

{ part: 'Connecting the parts', title: 'Reading a qubit', goal: 'Choose a readout that is clear, and quick.',
  idea: ['You do not measure a transmon directly. You couple it to a resonator at a very different frequency. The qubit’s state then shifts the resonator slightly, so you send a tone in and look at what comes back.', 'The two resonator frequencies, for 0 and for 1, are 2χ apart. χ depends on the coupling g, on the distance Δ between qubit and resonator, and on the anharmonicity. A plain LC circuit has no anharmonicity, so it would give no shift at all.', 'The resonator’s linewidth κ sets how fast it answers. The signal is clearest when 2χ is about equal to κ. Too much power breaks the picture: stay well under Δ²/4g² photons.'],
  controls: [['g', 'Qubit–resonator coupling', 20, 150, 1, 80, ' MHz'], ['D', 'Resonator above the qubit by', 0.6, 3, 0.05, 1.6, ' GHz'], ['k', 'Resonator linewidth κ', 0.1, 5, 0.05, 1, ' MHz']],
  out: s => { const x = chi(s.g / 1000, -s.D, -0.25) * 1000; return [['Shift between 0 and 1', f2(Math.abs(2 * x)) + ' MHz'], ['Shift ÷ linewidth', f2(Math.abs(2 * x) / s.k)], ['Answer time, about 1/κ', Math.round(1000 / (2 * PI * s.k)) + ' ns'], ['Photon limit', Math.round(s.D ** 2 / (4 * (s.g / 1000) ** 2))]]; },
  chart: s => { const x = chi(s.g / 1000, -s.D, -0.25) * 1000, l = c => arr(241, t => { const f = -6 + 12 * t; return [f, 1 / (1 + (2 * (f - c) / s.k) ** 2)]; }); return { x: [-6, 6], y: [0, 1.05], xl: 'probe tone, MHz from the middle', yl: 'resonator response', lines: [{ c: '--blue', n: 'qubit in 0', p: l(-x) }, { c: '--red', n: 'qubit in 1', p: l(x) }] }; },
  note: 'Pull the two peaks apart, but keep the linewidth large enough to answer quickly.',
  code: `g, delta, alpha = 0.080, -1.6, -0.25     # GHz; delta = qubit minus resonator
chi = g**2 * alpha / (delta*(delta + alpha))
kappa = 1e-3
print("shift between 0 and 1:", round(abs(2*chi)*1e3, 2), "MHz")
print("shift / linewidth:    ", round(abs(2*chi)/kappa, 2))
print("photon limit:         ", round(delta**2/(4*g**2)))`,
  explain: 'The names match what you see in papers: <code>chi</code>, <code>kappa</code>, <code>delta</code> and <code>alpha</code>. This formula holds when g is much smaller than Δ.',
  task: 'Find the g that makes the shift exactly equal to the 1 MHz linewidth.',
  sol: `g_best = np.sqrt(kappa/2 * abs(delta*(delta + alpha)/alpha))
print("g =", round(g_best*1e3, 1), "MHz")`,
  quiz: [['You double g and change nothing else. By what factor does χ grow?', () => 4, 0.001, 'χ goes as g².'], ['χ is 0.4 MHz. What linewidth in MHz gives the clearest signal?', () => 0.8, 0.01, 'κ ≈ 2χ.'], ['g = 100 MHz and Δ = 2 GHz. What is the photon limit Δ²/4g²?', () => 100, 0.5, '4 / (4 × 0.01) = 100.']] },

{ part: 'Making it work', title: 'What goes wrong', goal: 'Add up every way a qubit fails, and find the one to fix first.',
  idea: ['<b>T<sub>1</sub></b> is how long an excitation lasts. Some of it leaks into imperfect surfaces, described by a quality factor Q: T<sub>1</sub> = Q/(2πf). Some escapes through the readout resonator, which is called <b>Purcell</b> decay.', '<b>T<sub>2</sub></b> is how long the phase lasts. Losing the excitation also ruins the phase, so 1/T<sub>2</sub> = 1/(2T<sub>1</sub>) + 1/T<sub>φ</sub>. T<sub>2</sub> can never be longer than 2T<sub>1</sub>.', 'Rates add, so the worst one wins. Before you improve anything, find out which rate is largest.'],
  controls: [['Q', 'Material quality', 0.2, 10, 0.1, 2, ' million'], ['g', 'Coupling to the resonator', 20, 150, 1, 80, ' MHz'], ['k', 'Resonator linewidth κ', 0.1, 5, 0.05, 1, ' MHz'], ['Tp', 'Pure phase memory', 5, 500, 5, 100, ' µs']],
  out: s => { const a = t1Q(s.Q * 1e6, 5), b = purcell(s.g / 1000, 1.6, s.k / 1000), T1 = 1 / (1 / a + 1 / b), T2 = 1 / (1 / (2 * T1) + 1 / s.Tp); return [['T<sub>1</sub>', f1(T1) + ' µs'], ['T<sub>2</sub>', f1(T2) + ' µs'], ['Error in a 25 ns gate', pct((0.025 / 3) * (1 / T1 + 1 / T2))], ['Fix first', T1 > s.Tp ? 'phase noise' : a < b ? 'materials' : 'Purcell decay']]; },
  chart: s => { const a = t1Q(s.Q * 1e6, 5), b = purcell(s.g / 1000, 1.6, s.k / 1000); return { bars: [['Materials', 1 / a], ['Purcell', 1 / b], ['Phase noise', 1 / s.Tp]].map(([n, r]) => [n, r, f1(1 / r) + ' µs']), xl: 'rate of each problem (longer bar is worse)' }; },
  note: 'For a 5 GHz qubit with the resonator 1.6 GHz above it.',
  code: `f, Q, Tphi = 5.0e9, 2e6, 100e-6
g, delta, kappa = 80e6, 1.6e9, 1e6       # Hz

T1_material = Q/(2*np.pi*f)
T1_purcell = (delta/g)**2/(2*np.pi*kappa)
T1 = 1/(1/T1_material + 1/T1_purcell)
T2 = 1/(1/(2*T1) + 1/Tphi)
for name, t in [("material", T1_material), ("Purcell", T1_purcell), ("T1", T1), ("T2", T2)]:
    print(f"{name:9s}{t*1e6:7.1f} us")`,
  explain: 'Looping over a list of pairs prints a neat table. <code>{name:9s}</code> pads the text to nine characters.',
  task: 'Reduce the coupling to 50 MHz. How much longer does T<sub>1</sub> last?',
  sol: `T1_new = 1/(1/T1_material + 2*np.pi*kappa*(50e6/delta)**2)
print(f"T1 goes from {T1*1e6:.1f} to {T1_new*1e6:.1f} us")`,
  quiz: [['A 5 GHz qubit has Q = 1 million. What is T₁ in µs?', () => t1Q(1e6, 5), 0.5, '10⁶ / (2π × 5 × 10⁹) = 31.8 µs.'], ['Two decay paths each allow 60 µs on their own. What is T₁ with both, in µs?', () => 30, 0.1, 'Rates add: 1/60 + 1/60 = 1/30.'], ['T₁ is 40 µs and there is no other phase noise. What is T₂ in µs?', () => 80, 0.1, 'The limit is 2T₁.']] },

{ part: 'Making it work', title: 'Shaping control pulses', goal: 'Flip a qubit quickly without spilling into the next level.',
  idea: ['A gate is a short microwave burst. Shorter is better, because the qubit has less time to decay. But a short burst contains a wide spread of frequencies, and some of them drive the 1–2 step. That spill is called <b>leakage</b>.', 'Smooth pulses, such as a Gaussian, spread less than square ones. Larger anharmonicity also helps.', 'A trick called <b>DRAG</b> adds a second, smaller signal a quarter turn out of phase, shaped like the slope of the first. It cancels most of the leakage.'],
  controls: [['T', 'Pulse length', 4, 40, 0.5, 10, ' ns'], ['a', 'Anharmonicity', 100, 400, 10, 250, ' MHz'], ['drag', 'DRAG (0 off, 1 on)', 0, 1, 1, 0, '']],
  out: s => { const p = piPulse(s.T, -s.a / 1000, s.drag, 1, 300); return [['Reached 1', pct(p.p1)], ['Leaked to 2', p.leak < 1e-5 ? p.leak.toExponential(1) : pct(p.leak)]]; },
  chart: s => { const t = piPulse(s.T, -s.a / 1000, s.drag, 1, 300).trace; return { x: [0, s.T], y: [0, 1], xl: 'time, ns', yl: 'chance', lines: [{ c: '--mute', n: 'level 0', p: t.map(r => [r[0], r[2]]) }, { c: '--blue', n: 'level 1', p: t.map(r => [r[0], r[3]]) }, { c: '--red', n: 'level 2 (leak)', p: t.map(r => [r[0], r[4]]) }] }; },
  note: 'DRAG here fixes leakage only. The small error left in level 1 for short pulses comes from a frequency shift during the pulse, which labs correct by retuning it.',
  code: `def flip(T, alpha=-0.25, drag=True, steps=4000):
    s, dt = T/4, T/steps
    t = (np.arange(steps) + 0.5)*dt
    shape = np.exp(-(t - T/2)**2/(2*s**2)) - np.exp(-2)
    amp = np.pi/(shape.sum()*dt)
    x = amp*shape
    y = amp*(t - T/2)/s**2*np.exp(-(t - T/2)**2/(2*s**2))/(2*np.pi*alpha) * drag
    low = np.array([[0, 1, 0], [0, 0, np.sqrt(2)], [0, 0, 0]])
    psi = np.array([1, 0, 0], complex)
    for xi, yi in zip(x, y):
        H = (xi/2)*(low + low.T) + (yi/2)*1j*(low.T - low) + np.diag([0, 0, 2*np.pi*alpha])
        psi = expm(-1j*H*dt) @ psi
    return abs(psi)**2

for d in [False, True]:
    p = flip(8, drag=d, steps=800)
    print("DRAG" if d else "plain", "leak:", f"{p[2]:.1e}")`,
  explain: 'This is a small simulator. It cuts the pulse into short slices, treats the energy as constant in each, and multiplies the steps together. Many research notebooks do exactly this, often with QuTiP’s <code>mesolve</code>.',
  task: 'Without DRAG, find how leakage falls as the pulse grows from 8 to 12 to 16 ns.',
  sol: `for T in [8, 12, 16]:
    print(T, "ns leak:", f"{flip(T, drag=False, steps=800)[2]:.1e}")`,
  quiz: [['The 0–1 step is 5.00 GHz and the anharmonicity is −300 MHz. At what frequency in GHz does the unwanted 1–2 step sit?', () => 4.7, 0.005, '5.00 − 0.30.'], ['A gate takes 20 ns and T₁ is 40 µs. Roughly what is gate time ÷ T₁?', () => 0.0005, 0.00001, '20 / 40,000. Shorter gates lose less.'], ['Which level does leakage go to? Give its number.', () => 2, 0, 'Level 2 is outside the qubit, so a check for 0 or 1 can misread it.']] },

{ part: 'Making it work', title: 'The dual-rail chip', goal: 'Combine everything into one error-detecting qubit.',
  idea: ['Take two transmons at the same frequency and couple them strongly. The qubit is now a single excitation shared by the pair. Its two states are the lower and upper shared levels, 2g apart. The <a href="../dual-rail/index.html">dual-rail lab</a> lets you play with one.', 'Losing the excitation leaves the pair empty, and that can be caught. Slow frequency noise barely moves the 2g gap, so the phase lasts much longer than in one transmon.', 'One resonator, coupled equally to both transmons, can ask “empty or not?” The trick is to make it shift by the same amount for both shared states. Then the check learns nothing about the qubit. The upper state leaks through the resonator faster, because its two halves push the resonator together. In the lower state they cancel.'],
  controls: [['Cc', 'Capacitor between the rails', 0.5, 6, 0.1, 3, ' fF'], ['G1', 'Rail A to resonator', 1, 8, 0.1, 4, ' fF'], ['G2', 'Rail B to resonator', 1, 8, 0.1, 4, ' fF'], ['fr', 'Resonator frequency', 6, 8, 0.05, 7, ' GHz']],
  out: s => { const d = design({ CA: 84 - s.G1, CB: 84 - s.G2, Cc: s.Cc, RA: 8.5, RB: 8.5, fr: s.fr, GA: s.G1, GB: s.G2, Qc: 8000, Qi: 2e6 }); return [['Gap between the two states', Math.round(d.split * 1000) + ' MHz'], ['Shift, lower state', f2(Math.abs(d.shiftL) * 1000) + ' MHz'], ['Shift, upper state', f2(Math.abs(d.shiftH) * 1000) + ' MHz'], ['Mismatch ÷ linewidth', pct(Math.abs(d.shiftL - d.shiftH) / d.kappa)]]; },
  chart: s => { const d = design({ CA: 84 - s.G1, CB: 84 - s.G2, Cc: s.Cc, RA: 8.5, RB: 8.5, fr: s.fr, GA: s.G1, GB: s.G2, Qc: 8000, Qi: 2e6 }), k = d.kappa * 1000, l = c => arr(241, t => { const f = -4 + 6 * t; return [f, 1 / (1 + (2 * (f - c) / k) ** 2)]; }); return { x: [-4, 2], y: [0, 1.05], xl: 'probe tone, MHz from the empty pair’s resonance', yl: 'resonator response', lines: [{ c: '--red', n: 'empty: photon lost', p: l(0) }, { c: '--blue', n: 'lower state', p: l(d.shiftL * 1000) }, { c: '--ink', dash: 1, n: 'upper state', p: l(d.shiftH * 1000) }] }; },
  note: 'Aim for the two qubit curves on top of each other and well away from the empty one. Then make the rails unequal and watch them split.',
  code: `fq, alpha, g = 5.19, -0.25, 0.090        # GHz, both rails the same
fr, gr = 7.0, 0.068

def block(N):                            # all ways to share N photons
    S = [(i, j, N-i-j) for i in range(N+1) for j in range(N+1-i)]
    H = np.zeros((len(S), len(S)))
    for p, (i, j, r) in enumerate(S):
        H[p, p] = fq*(i+j) + alpha/2*(i*(i-1) + j*(j-1)) + fr*r
        for (di, dj, dr), c, w in [((-1,1,0), g, i*(j+1)), ((-1,0,1), gr, i*(r+1)), ((0,-1,1), gr, j*(r+1))]:
            if w and (i+di, j+dj, r+dr) in S:
                q = S.index((i+di, j+dj, r+dr))
                H[p, q] = H[q, p] = c*np.sqrt(w)
    return np.linalg.eigvalsh(H)

one, two = block(1), block(2)            # sorted energies
print("gap between the states:", round((one[1]-one[0])*1e3, 1), "MHz")
print("resonator, pair empty: ", round(one[2], 5), "GHz")
print("shift, lower state:", round((two[3]-one[0]-one[2])*1e3, 3), "MHz")
print("shift, upper state:", round((two[4]-one[1]-one[2])*1e3, 3), "MHz")`,
  explain: 'Photons only move around here, so states with one photon and states with two never mix. That lets you solve two small matrices instead of one large one. Level 3 of the two-photon block is “lower state plus one resonator photon”, and level 4 is “upper state plus one”.',
  task: 'Real transmons never match exactly. Work out how far a 10 MHz mismatch moves the gap, and compare it with 10 MHz.',
  sol: `d = 10.0; gap = lambda d: np.sqrt((2*90)**2 + d**2)
print("gap moves by", round(gap(d) - gap(0), 3), "MHz for a", d, "MHz mismatch")`,
  quiz: [['g = 90 MHz between the rails. How far apart are the two qubit states, in MHz?', () => 180, 0.5, 'They are 2g apart.'], ['How many photons are in the pair after an erasure?', () => 0, 0, 'Both rails are empty, which is what the check looks for.'], ['The check shifts the lower state by 0.80 MHz and the upper by 0.80 MHz. How much does it learn about which state it is, in MHz of difference?', () => 0, 0.001, 'No difference means no information, so the qubit is not disturbed.']] },

{ part: 'From drawing to energy levels', title: 'Where to couple', goal: 'Choose a quarter or half wave resonator, and the best place to attach a qubit.',
  idea: ['A capacitor couples through <b>voltage</b>. So attach it where the resonator’s voltage is large, called an <b>antinode</b>, and never where it is zero, called a <b>node</b>.', 'An open end always has the largest voltage. An end shorted to ground always has none. A <b>quarter wave</b> resonator has one of each, so there is one good end. A <b>half wave</b> resonator is open at both ends and has a node in the middle, so the qubit can sit at one end and the feed line at the other.', 'Near its resonance, either one behaves like an LC circuit. Seen from the open end, a quarter wave has C = π/(4ωZ) and a half wave has twice that. More capacitance means less voltage from the same photon, so a half wave couples more weakly.'],
  controls: [['k', 'Quarter (0) or half wave (1)', 0, 1, 1, 0, ''], ['x', 'Attached at', 0, 100, 1, 0, '% of the length'], ['f', 'Resonator frequency', 4, 9, 0.05, 7, ' GHz']],
  out: s => { const h = !!s.k, C = lineC(s.f, h), v = Math.abs(Math.cos(PI * s.x / 100 * (h ? 1 : 0.5))); return [['Length', f2(quarter(s.f) * (h ? 2 : 1)) + ' mm'], ['Equivalent capacitor', Math.round(C) + ' fF'], ['Voltage of half a photon here', f2(Math.sqrt(K.h * s.f * 1e9 / (2 * C * 1e-15)) * 1e6 * v) + ' µV']]; },
  chart: s => { const l = h => arr(101, t => [100 * t, Math.sqrt(K.h * s.f * 1e9 / (2 * lineC(s.f, h) * 1e-15)) * 1e6 * Math.cos(PI * t * (h ? 1 : 0.5))]); return { x: [0, 100], y: [-4, 4], xl: 'position along the resonator, %', lines: [{ c: s.k ? '--mute' : '--red', dash: s.k, n: 'quarter wave', p: l(false) }, { c: s.k ? '--red' : '--mute', dash: 1 - s.k, n: 'half wave', p: l(true) }], at: s.x }; },
  note: 'Voltage of the quiet, empty resonator, in microvolts. The sign only says which way the voltage points.',
  code: `c = 299792458
v = c/np.sqrt((1 + 11.45)/2)             # wave speed on silicon, m/s

def as_LC(f, Z=50, half=False):          # f in GHz -> length mm, C fF, L nH
    w = 2*np.pi*f*1e9
    length = v/(f*1e9)/(2 if half else 4)
    C = np.pi/((2 if half else 4)*w*Z)
    return length*1e3, C*1e15, 1/(w**2*C)*1e9

for half in [False, True]:
    length, C, L = as_LC(7, half=half)
    print("half   " if half else "quarter", f"{length:.2f} mm, {C:.0f} fF, {L:.2f} nH")`,
  explain: 'The function gives back three numbers at once. This is how you move between a drawing, which has a length, and a circuit, which has L and C. A circuit simulator does the same job with a real transmission line.',
  task: 'Coupling is proportional to 1/√C. By what factor does it drop when you change from quarter to half wave?',
  sol: `ratio = np.sqrt(as_LC(7)[1]/as_LC(7, half=True)[1])
print("coupling drops to", round(ratio, 3), "of its value")`,
  quiz: [['How far along a half wave resonator is its voltage zero, in % of the length?', () => 50, 0.5, 'The middle is a node, so a capacitor there does nothing.'], ['A quarter wave resonator looks like 400 fF. What does a half wave at the same frequency and impedance look like, in fF?', () => 800, 1, 'Twice the length stores twice the energy.'], ['How large is the voltage at the shorted end, compared with the open end?', () => 0, 0.001, 'Ground holds it at zero.']] },

{ part: 'From drawing to energy levels', title: 'Ports and admittance', goal: 'Look into a circuit through one opening, and read off its resonances.',
  idea: ['A <b>port</b> is a pair of points where you connect a probe. You send in a signal at each frequency and record what comes back. The circuit behind it can be as complicated as you like. That is why it is called a <b>network</b>.', 'The same answer has three forms. <b>S</b> is how much bounces back, which labs measure. <b>Z</b> is voltage over current. <b>Y</b>, the admittance, is current over voltage. With one port, Y is just 1/Z. With several, Y<sub>11</sub> means the other ports are shorted, while 1/Z<sub>11</sub> means they are left open, so the two differ.', 'Put the port across the junction. The circuit resonates where the imaginary part of Y crosses zero <b>going up</b>. A jump from plus to minus infinity is not a resonance of this port. If neither side of the junction touches ground, use the <b>differential</b> port: the voltage between the two islands.'],
  controls: [['LJ', 'Junction inductance', 6, 16, 0.1, 10, ' nH'], ['C', 'Qubit capacitor', 50, 140, 1, 85, ' fF'], ['Cg', 'Qubit to resonator', 1, 25, 0.5, 8, ' fF'], ['fr', 'Bare resonator', 5.5, 8, 0.05, 7, ' GHz']],
  out: s => { const [q, r] = modes({ ...s, Cc: 4 }); return [['Qubit crossing', f3(q.f) + ' GHz'], ['Resonator crossing', f3(r.f) + ' GHz'], ['Qubit without the resonator', f3(lcFreq(s.LJ, s.C)) + ' GHz']]; },
  chart: s => { const p = { ...s, Cc: 4 }, pole = 1 / (2 * PI * Math.sqrt(lineL(s.fr) * (lineC(s.fr) + 4 + s.Cg) * 1e-24)) / 1e9, seg = (a, b) => arr(400, t => { const f = a + (b - a) * t; return [f, Math.max(-9, Math.min(9, admittance(p, f)))]; }); return { x: [3, 9], y: [-6, 6], xl: 'frequency, GHz', lines: [{ c: '--mute', dash: 1, n: 'zero', p: [[3, 0], [9, 0]] }, { c: '--blue', n: 'imaginary part of Y, millisiemens', p: seg(3, pole - 1e-4) }, { c: '--blue', p: seg(pole + 1e-4, 9) }] }; },
  note: 'Each upward crossing is one mode. The steeper the crossing, the less the junction feels that mode. Make the coupling larger and watch the second crossing move away from the jump.',
  code: `def Y_junction(f, LJ=10e-9, C=85e-15, Cg=8e-15, fr=7.0, Cc=4e-15):
    w = 2*np.pi*f*1e9
    _, CR, LR = as_LC(fr)
    Y_res = 1j*w*(CR*1e-15 + Cc) + 1/(1j*w*LR*1e-9)     # resonator to ground
    Y_arm = 1/(1/(1j*w*Cg) + 1/Y_res)                    # in series with Cg
    return 1j*w*C + 1/(1j*w*LJ) + Y_arm                  # in parallel with the junction

f = np.linspace(3, 9, 60001)
B = Y_junction(f).imag
up = np.where((B[:-1] < 0) & (B[1:] >= 0))[0] + 1
print("modes at", np.round(f[up], 3), "GHz")`,
  explain: 'Parts in parallel add their admittances. Parts in series add their impedances. The last lines look for places where one point is below zero and the next is above. Libraries such as <code>scikit-rf</code> do the first half for any circuit.',
  task: 'Remove the resonator by setting <code>Cg</code> to almost zero. Does the qubit crossing move to the plain LC frequency?',
  sol: `B0 = Y_junction(f, Cg=1e-20).imag
up0 = np.where((B0[:-1] < 0) & (B0[1:] >= 0))[0] + 1
print("mode at", np.round(f[up0], 3), " plain LC:", round(1/(2*np.pi*np.sqrt(10e-9*85e-15))/1e9, 3))`,
  quiz: [['Im Y crosses zero upward at 4.9 and 7.0 GHz, and jumps from +∞ to −∞ at 6.95 GHz. How many modes does the port see?', () => 2, 0, 'The jump is not a mode of this port.'], ['One port has Z = 200 Ω. What is Y in millisiemens?', () => 5, 0.01, '1/200 = 0.005 siemens.'], ['One island is at +3 µV and the other at −2 µV. What is the differential voltage in µV?', () => 5, 0.01, 'The junction only feels the difference.']] },

{ part: 'From drawing to energy levels', title: 'The black-box method', goal: 'Turn any circuit around a junction into qubit frequency, anharmonicity, shift and linewidth.',
  idea: ['This is how chips are checked before they are made. Replace the junction with a plain inductor and find the modes. Then ask how much each mode swings the <b>phase</b> across the junction, called φ. A steep crossing of Im Y means a small φ. For the qubit φ is about 0.4, and for the resonator it is often below 0.05.', 'Now put back what you left out. The junction’s energy is a cosine, and the plain inductor covered only its first curve. The rest is −E<sub>J</sub>(φ⁴/24 − φ⁶/720 + …). It bends the ladders and links the modes.', 'The result is the <b>chi matrix</b>. On its diagonal is each mode’s anharmonicity. Off the diagonal is how far one photon in one mode moves the other, which is the readout shift. A good first guess is −E<sub>J</sub>φ⁴/2 for the first and −E<sub>J</sub>φ<sub>q</sub>²φ<sub>r</sub>² for the second.', 'A computer keeps only so many levels and so many terms. Add more until the answer stops moving. That is <b>convergence</b>, and too few levels can even give the wrong sign.'],
  controls: [['LJ', 'Junction inductance', 6, 16, 0.1, 10, ' nH'], ['C', 'Qubit capacitor', 50, 140, 1, 85, ' fF'], ['Cg', 'Qubit to resonator', 1, 25, 0.5, 8, ' fF'], ['Cc', 'Resonator to feed line', 1, 12, 0.1, 4, ' fF'], ['N', 'Qubit levels kept', 3, 10, 1, 8, '']],
  out: s => { const b = blackBox({ ...s, fr: 7 }, s.N); return [['Qubit', f3(b.fq) + ' GHz'], ['Anharmonicity', Math.round(b.anh * 1000) + ' MHz'], ['Shift per photon', f2(b.chi * 1000) + ' MHz'], ['Resonator linewidth', f2(b.r.kappa) + ' MHz']]; },
  chart: s => { const p = arr(8, t => { const n = 3 + Math.round(7 * t); return [n, blackBox({ ...s, fr: 7 }, n, 10, 1).anh * 1000]; }), e = p.at(-1)[1]; return { x: [3, 10], y: [Math.min(-300, e * 1.3), 150], xl: 'qubit levels kept', lines: [{ c: '--mute', dash: 1, n: 'settled value', p: [[3, e], [10, e]] }, { c: '--blue', n: 'anharmonicity found, MHz', p }], at: s.N }; },
  note: 'The resonator is a 7 GHz quarter wave. The shift is the full move of the resonator when the qubit goes from 0 to 1. Some papers call half of that χ.',
  code: `from math import factorial

e, h = 1.602176634e-19, 6.62607015e-34

def black_box(LJ=10e-9, levels=8, order=10, res_levels=3, **circuit):
    B = Y_junction(f, LJ=LJ, **circuit).imag
    up = np.where((B[:-1] < 0) & (B[1:] >= 0))[0] + 1
    slope = np.gradient(B, 2*np.pi*f*1e9)[up]
    Z = 2/(2*np.pi*f[up]*1e9*slope)                      # each mode as an LC circuit
    phi = np.sqrt(4*np.pi*e**2/h*Z)                      # its swing across the junction
    EJ = (h/(2*e))**2/(4*np.pi**2*LJ)/h/1e9
    n = [levels, res_levels]
    a = [np.diag(np.sqrt(np.arange(1, k)), 1) for k in n]
    a = [np.kron(a[0], np.eye(n[1])), np.kron(np.eye(n[0]), a[1])]
    X = sum(p*(m + m.T) for p, m in zip(phi, a))
    H = sum(fm*m.T @ m for fm, m in zip(f[up], a))
    for k in range(4, order+1, 2):
        H = H - (-1)**(k//2)*EJ/factorial(k)*np.linalg.matrix_power(X, k)
    E, V = np.linalg.eigh(H)
    level = lambda i, j: E[np.argmax(abs(V[i*n[1]+j]))]   # the level most like i and j photons
    g, q, r = level(0,0), level(1,0), level(0,1)
    return q-g, (level(2,0)-2*q+g)*1e3, (level(1,1)-q-r+g)*1e3, phi

fq, anh, shift, phi = black_box()
print("phase swings:", np.round(phi, 4))
print(f"qubit {fq:.3f} GHz, anharmonicity {anh:.0f} MHz, shift {shift:.2f} MHz")`,
  explain: 'Follow it in order: crossings, slopes, phase swings, then the matrix for the energy. <code>level(1, 1)</code> finds the state with one photon in each mode. If it cost exactly the sum of the two, the shift would be zero.',
  task: 'Print the anharmonicity for 3, 4, 6, 8 and 10 levels. How many are enough?',
  sol: `for n in [3, 4, 6, 8, 10]:
    print(n, "levels:", round(black_box(levels=n)[1], 1), "MHz")`,
  quiz: [['The levels with (0,0), (1,0), (0,1) and (1,1) photons are 0, 5.0, 7.0 and 11.998 GHz. What is the shift per photon in MHz?', () => -2, 0.01, '11.998 − 5.0 − 7.0 = −0.002 GHz.'], ['E_J = 16 GHz and φ = 0.4 for the qubit. What is the first guess for the anharmonicity in MHz?', () => -204.8, 3, '−16 × 0.4⁴ / 2 = −0.205 GHz.'], ['A 7 GHz resonator has Q = 14,000. What is its linewidth in MHz?', () => 0.5, 0.005, 'Linewidth is frequency ÷ Q.']] }
];
const therm = (f, mK) => Math.exp(-K.h * f * 1e9 / (1.380649e-23 * mK * 1e-3));
if (typeof module !== 'undefined') module.exports = { LESSONS };
