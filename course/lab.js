'use strict';
// The circuit lab: from a drawing to a qubit, one step at a time. Physics is in physics.js.
const LAB_START = { LJ: 9, CJ: 70, C1: 60, C2: 60, Cg: 12, fr: 7, Cc: 5, half: false };
const LAB_GOALS = [['anharmonicity', 'Anharmonicity', 240, b => -b.anh * 1000, 'Less capacitance between the islands gives more.', 7], ['shift', 'Readout shift', 1.5, b => -b.chi * 1000, 'Change the capacitor between the qubit and the resonator. The shift grows with its square.', 11], ['width', 'Resonator linewidth', 1.5, b => b.r.kappa, 'Change the capacitor to the feed line. The linewidth grows with its square.', 11]];
const LAB_ANSWER = { CJ: 56, Cg: 10, Cc: 6.2, LJ: 9 };
const LAB_CODE = [
`import numpy as np
c, e, h = 299792458, 1.602176634e-19, 6.62607015e-34

w0 = 2*np.pi*7.0e9                       # a 7 GHz quarter wave, 50 ohm
CR = np.pi/(4*w0*50)
parts = {
    "Cc": ("C", 5e-15),                  # feed line to resonator
    "CR": ("C", CR), "LR": ("L", 1/(w0**2*CR)),
    "Cg": ("C", 12e-15),                 # resonator to island 1
    "CJ": ("C", 70e-15), "LJ": ("L", 9e-9),
    "C1": ("C", 60e-15), "C2": ("C", 60e-15),
    "R50": ("R", 50.0),                  # the feed line
}
connections = [                          # one line for each point where wires meet
    [("Cc", 1), ("CR", 0), ("LR", 0), ("Cg", 0)],                    # resonator
    [("Cg", 1), ("CJ", 0), ("LJ", 0), ("C1", 0)],                    # island 1
    [("CJ", 1), ("LJ", 1), ("C2", 0)],                               # island 2
    [("Cc", 0), ("R50", 0)],                                         # feed line
    [("CR", 1), ("LR", 1), ("C1", 1), ("C2", 1), ("R50", 1)],        # ground, last
]
legs = [leg for point in connections for leg in point]
print(len(parts), "parts,", len(legs), "legs, each used once:", len(set(legs)) == 2*len(parts))`,
`def Y_junction(f, parts=parts):
    """Admittance between the two islands at frequency f, in GHz."""
    w = 2*np.pi*f*1e9
    y = {"C": lambda v: 1j*w*v, "L": lambda v: 1/(1j*w*v), "R": lambda v: 1/v}
    where = {leg: n for n, point in enumerate(connections) for leg in point}
    A = np.zeros((len(connections), len(connections)), complex)
    for name, (kind, value) in parts.items():
        i, j, Y = where[name, 0], where[name, 1], y[kind](value)
        A[i, i] += Y; A[j, j] += Y; A[i, j] -= Y; A[j, i] -= Y
    Z = np.linalg.inv(A[:-1, :-1])       # leave out ground
    d = np.array([0, 1, -1, 0])          # island 1 minus island 2
    return 1/(d @ Z @ d)

for f in [4, 5, 6, 7]:
    print(f, "GHz: Im Y =", round(Y_junction(f).imag*1e3, 3), "millisiemens")`,
`def find_modes(parts=parts, lo=3, hi=9):
    f = np.linspace(lo, hi, 1201)
    B = np.array([Y_junction(x, parts).imag for x in f])
    out = []
    for i in np.where((B[:-1] < 0) & (B[1:] >= 0))[0]:
        a, b = f[i], f[i+1]
        for _ in range(40):              # halve the gap until the zero is found
            m = (a + b)/2
            if Y_junction(m, parts).imag < 0: a = m
            else: b = m
        d = 1e-5
        slope = (Y_junction(a+d, parts).imag - Y_junction(a-d, parts).imag)/(2*d*2*np.pi*1e9)
        Zeff = 2/(2*np.pi*a*1e9*slope)
        phi = np.sqrt(4*np.pi*e**2/h*Zeff)
        width = Y_junction(a, parts).real/(slope/2)/(2*np.pi)/1e6
        out.append((a, phi, width))      # GHz, phase swing, linewidth in MHz
    return out

modes = find_modes()
for f, phi, width in modes:
    print(f"mode at {f:.3f} GHz, phase swing {phi:.4f}, linewidth {width:.4f} MHz")`,
`from math import factorial

def chi_matrix(modes, LJ, levels=8, order=10):
    EJ = (h/(2*e))**2/(4*np.pi**2*LJ)/h/1e9
    n = [levels, 4]
    a = [np.kron(np.diag(np.sqrt(np.arange(1, n[0])), 1), np.eye(n[1])),
         np.kron(np.eye(n[0]), np.diag(np.sqrt(np.arange(1, n[1])), 1))]
    X = sum(phi*(m + m.T) for (f, phi, _), m in zip(modes, a))
    H = sum(f*m.T @ m for (f, _, _), m in zip(modes, a))
    for k in range(4, order+1, 2):       # the part of the cosine the inductor left out
        H = H - (-1)**(k//2)*EJ/factorial(k)*np.linalg.matrix_power(X, k)
    E, V = np.linalg.eigh(H)
    level = lambda i, j: E[np.argmax(abs(V[i*n[1]+j]))] - E[np.argmax(abs(V[0]))]
    q, r = level(1, 0), level(0, 1)
    chi = np.array([[level(2,0)-2*q, level(1,1)-q-r], [level(1,1)-q-r, level(0,2)-2*r]])*1e3
    return q, r, chi

q, r, chi = chi_matrix(modes, LJ=9e-9)
print(f"qubit {q:.3f} GHz, resonator {r:.3f} GHz")
print("chi matrix, MHz:")
print(chi.round(3))`,
`for name, (f, phi, width) in zip(["qubit", "resonator"], modes):
    Q = f*1e3/width
    lifetime = Q/(2*np.pi*f*1e9)
    print(f"{name:10s} Q = {Q:9.0f}, lifetime {lifetime*1e6:8.3f} us")`,
`def design(CJ=70, Cg=12, Cc=5, LJ=9):    # fF, fF, fF, nH
    p = dict(parts, CJ=("C", CJ*1e-15), Cg=("C", Cg*1e-15), Cc=("C", Cc*1e-15), LJ=("L", LJ*1e-9))
    m = find_modes(p)
    q, r, chi = chi_matrix(m, LJ*1e-9)
    for name, got, goal in [("anharmonicity", -chi[0,0], 240), ("shift", -chi[0,1], 1.5), ("linewidth", m[1][2], 1.5)]:
        print(f"{name:14s}{got:8.2f} MHz, goal {goal:5}", "pass" if abs(got/goal - 1) < 0.05 else "not yet")

design(CJ=70, Cg=12, Cc=5, LJ=9)`];
// Questions: [text, choices, index of the right one, why]
const LAB_QUIZ = {
  build: [['You choose a half wave resonator. Where could you attach the qubit so that it feels nothing?', ['At either end', 'In the middle', 'A quarter of the way along'], 1, 'The voltage is zero in the middle. A capacitor needs voltage.']],
  list: [['What does one line of the list stand for?', ['One part', 'One point where wires meet', 'One loop of current'], 1, 'Each line lists every leg soldered to that point. A leg appears exactly once in the whole list.']],
  look: [['Why look at the difference between the islands, and not at one island?', ['It is less noisy', 'The junction only feels the difference', 'One island has no voltage'], 1, 'Raising both islands together changes nothing across the junction.'], ['One probe is on island 1 and one on island 2. A program turns them into “difference” and “average”. Which do you keep for the junction?', ['Difference', 'Average', 'Both'], 0, 'In scikit-rf this is se2gmm(p=1). The difference comes first, as port 0.']],
  cosine: [['The inductor circuit has its qubit mode higher than the real qubit. Why?', ['The resonator pushes it up', 'The inductor leaves out the bending of the cosine, which lowers the levels', 'It is a rounding error'], 1, 'The first step drops by roughly E_C once the cosine is back.'], ['The off-diagonal number is −1 MHz. What do you see in the lab?', ['The resonator moves 1 MHz down when the qubit is excited', 'The qubit lasts 1 µs', 'The qubit’s second step is 1 MHz lower'], 0, 'That movement is what tells you the state of the qubit.'], ['You keep three levels and the anharmonicity comes out positive. What do you do?', ['Report it', 'Make the junction larger', 'Keep more levels until the answer stops moving'], 2, 'A transmon’s anharmonicity is negative. The top level kept is always wrong, because its neighbour above is missing.']],
  loss: [['You double the capacitor to the feed line. Roughly what happens to the linewidth?', ['It doubles', 'It grows four times', 'It halves'], 1, 'The current through it doubles, and power goes as the square.'], ['Suppose the feed line alone would let the qubit last 130 µs, and the materials alone 100 µs. How long does it last?', ['115 µs', '57 µs', '230 µs'], 1, 'Rates add: 1/130 + 1/100 = 1/57.']]
};
function schematic(p, hot = -1) {
  const col = i => i === hot ? 'var(--red)' : 'var(--ink)', w = (d, i) => `<path d="${d}" fill="none" stroke="${col(i)}" stroke-width="${i === hot ? 3.5 : 2}"/>`, t = (x, y, s, a = 'middle', k = '') => `<text x="${x}" y="${y}" text-anchor="${a}" ${k}>${s}</text>`;
  const cap = (x, y, across) => `<g stroke="var(--ink)" stroke-width="3">${across ? `<path d="M${x - 4} ${y - 13}v26M${x + 4} ${y - 13}v26"/>` : `<path d="M${x - 13} ${y - 4}h26M${x - 13} ${y + 4}h26"/>`}</g>`, gnd = x => `<path d="M${x - 11} 252h22M${x - 7} 257h14M${x - 3} 262h6" stroke="${col(4)}" stroke-width="2"/>`;
  const coil = (x, y) => `<path d="M${x} ${y - 24}c14 0 14 12 0 12c14 0 14 12 0 12c14 0 14 12 0 12c14 0 14 12 0 12" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
  return `<svg viewBox="0 0 760 300" role="img" aria-label="Circuit: feed line, resonator, and a qubit made of two islands joined by a junction">
${w('M40 70H112', 3)}${w('M40 70V150', 3)}${w('M40 180V252', 4)}<rect x="32" y="150" width="16" height="30" fill="none" stroke="var(--ink)" stroke-width="2"/>${gnd(40)}
${w('M120 70H332', 0)}${w('M190 70V146M250 70V126', 0)}${w('M190 154V252M250 174V252', 4)}${gnd(190)}${gnd(250)}${cap(116, 70, 1)}${cap(190, 150)}${coil(250, 150)}
${w('M340 70H440V132H500M440 132V200H500M400 70V176', 1)}${cap(336, 70, 1)}${w('M400 184V252', 4)}${gnd(400)}${cap(400, 180)}
${w('M508 132H570V200H524M570 166H640V176', 2)}${cap(504, 132, 1)}<path d="M500 200h24M505 193l14 14m0-14l-14 14" stroke="var(--red)" stroke-width="3" fill="none"/>${w('M640 184V252', 4)}${gnd(640)}${cap(640, 180)}
${t(56, 169, '50 Ω', 'start')}${t(116, 46, `${p.Cc} fF`)}${t(336, 46, `${p.Cg} fF`)}${t(178, 208, `${Math.round(lineC(p.fr, p.half))} fF`, 'end')}${t(272, 154, `${f2(lineL(p.fr, p.half))} nH`, 'start')}${t(388, 208, `${p.C1} fF`, 'end')}${t(504, 112, `${p.CJ} fF`)}${t(512, 226, `${p.LJ} nH`)}${t(656, 208, `${p.C2} fF`, 'start')}
${t(40, 24, 'Feed line', 'middle', 'class="ink"')}${t(220, 24, 'Resonator', 'middle', 'class="ink"')}${t(420, 24, 'Island 1', 'middle', 'class="ink"')}${t(600, 150, 'Island 2', 'start', 'class="ink"')}${t(512, 246, 'junction')}</svg>`;
}
// Multiple-choice questions, shared with the layout class
const mcHtml = (quiz, k) => quiz[k].map(([q, a], n) => `<fieldset class="mc" data-q="${k}-${n}"><legend>${q}</legend>${a.map((t, j) => `<button data-a="${j}" aria-pressed="false">${t}</button>`).join('')}<p aria-live="polite"></p></fieldset>`).join('');
function wireMc(root, quiz, name) {
  root.querySelectorAll('.mc').forEach(fs => {
    const [k, n] = fs.dataset.q.split('-'), [, , right, why] = quiz[k][n], id = name + '-' + fs.dataset.q, all = fs.querySelectorAll('button');
    const pick = j => { all.forEach((b, m) => b.setAttribute('aria-pressed', m === j)); fs.querySelector('p').innerHTML = j === right ? `<b>Right.</b> ${sub(why)}` : 'Not that one. Try again.'; if (j === right) { saved.right[id] = 1; keep(); } };
    all.forEach((b, j) => { b.onclick = () => pick(j); }); if (saved.right[id]) pick(right);
  });
}
function circuitLab() {
  const i = LESSONS.length, P = saved.lab = { ...LAB_START, ...saved.lab }, S = { N: 8, order: 10, hits: [], hot: -1 };
  const quiz = k => mcHtml(LAB_QUIZ, k);
  const cell = (n, label) => `<div class="pycell"><h3>In Python</h3><p>${label}</p>${cellHtml({ key: 'lab-' + n, space: 'lab', before: LAB_CODE.slice(0, n).map((c, j) => ['lab-' + j, c]), code: LAB_CODE[n], out: LAB_OUT[n], label: 'Python for this step' })}</div>`;
  const slide = (id, n, a, b, st, u) => `<label for="l-${id}"><span>${n}</span><output data-o="${id}"></output><input type="range" id="l-${id}" data-k="${id}" min="${a}" max="${b}" step="${st}" data-u="${u}"></label>`;
  const row = (n, t) => `<button class="wire" data-n="${n}"><code>${t}</code></button>`;
  page.innerHTML = `<section class="band idea"><p class="mute" style="margin:0 0 12px"><a href="#start">All classes</a> · Class ${i + 1} of ${LESSONS.length + EXTRA.length}</p><h1>From a circuit to a qubit</h1><p>This is the whole method in one place, the way a research notebook does it. You build a circuit, look at it through the junction, find its modes, turn them into a qubit, and then change it to order.</p><p>It uses classes 11, 12 and 15 to 17. Everything runs on this page.</p></section>
<section class="band tint"><h2>1. Build the circuit</h2><p>The qubit is two metal islands joined by a junction, and neither one is grounded. For now the junction is drawn as a cross and treated as a plain inductor.</p><div class="lab"><div><div data-sch></div><p class="mute" data-res></p></div><div class="ctl"><div class="row" role="group" aria-label="Resonator"><button data-half="0">Quarter wave</button><button data-half="1">Half wave</button></div>${slide('LJ', 'Junction inductance', 6, 14, 0.1, ' nH')}${slide('CJ', 'Between the islands', 30, 120, 1, ' fF')}${slide('Cg', 'Qubit to resonator', 2, 25, 0.5, ' fF')}</div></div>${quiz('build')}</section>
<section class="band"><h2>2. Write it as a list</h2><p>A program cannot see a drawing, so you tell it which legs touch. Choose a line to see that point light up in the circuit.</p><div class="lab"><div data-sch></div><div class="wires">${row(0, 'Cc·1  CR·0  LR·0  Cg·0')}${row(1, 'Cg·1  CJ·0  LJ·0  C1·0')}${row(2, 'CJ·1  LJ·1  C2·0')}${row(3, 'Cc·0  R50·0')}${row(4, 'CR·1  LR·1  C1·1  C2·1  R50·1')}</div></div>${quiz('list')}${cell(0, 'Every part has a kind, a value and two legs, 0 and 1. The last line counts the legs, which catches most mistakes. scikit-rf uses the same kind of list, with <code>tline.capacitor(...)</code> for the parts and <code>rf.Circuit(connections)</code> to join them.')}</section>
<section class="band tint"><h2>3. Look through the junction</h2><p>This is Im Y between the two islands. A mode is where the line crosses zero going up. <b>Click both modes on the chart.</b></p><div class="lab"><div><svg id="ch" role="img" aria-label="Imaginary part of the admittance against frequency" style="cursor:crosshair"></svg><p id="hit" aria-live="polite" style="font-size:18px"></p><div class="row"><button id="show">Show me</button></div></div><div class="ctl">${slide('LJ', 'Junction inductance', 6, 14, 0.1, ' nH')}${slide('Cg', 'Qubit to resonator', 2, 25, 0.5, ' fF')}</div></div>${quiz('look')}${cell(1, 'The table <code>A</code> adds up the admittance at every point. Its inverse gives every voltage, and <code>d</code> picks out the difference between the islands. Try <code>d = [0, 1, 0, 0]</code>, which looks at island 1 alone.')}</section>
<section class="band"><h2>4. Measure each mode</h2><p>The slope at a crossing tells you how much of that mode is in the junction. A gentle slope means a large phase swing, so the junction feels it strongly.</p><div class="scroll"><table><thead><tr><th>Mode</th><th>Frequency</th><th>Phase swing φ</th><th>Share of the junction</th></tr></thead><tbody id="mt"></tbody></table></div>${cell(2, 'It scans for a change of sign, closes in on the exact zero, then measures the slope there. A program that only reads the nearest point of a coarse scan can be 10% wrong for a narrow resonator.')}</section>
<section class="band tint"><h2>5. Put the cosine back</h2><p>The real junction is a cosine, not an inductor. Adding the missing part turns two plain ladders into a qubit and its readout.</p><div class="lab"><div><div class="chi" id="chi"></div><p id="say" style="font-size:18px"></p><dl class="nums" id="lv"></dl></div><div class="ctl">${slide('N', 'Qubit levels kept', 3, 10, 1, '')}${slide('order', 'Highest power of φ', 4, 12, 2, '')}<p class="mute">Bring both down and watch the answer go wrong. Bring them up until it stops moving.</p></div></div>${quiz('cosine')}${cell(3, 'Give <code>chi_matrix</code> the same junction you put in the circuit. If the two values differ, the program will not complain, but the answer is wrong. Change <code>LJ</code> here to 7.5e-9 and see by how much.')}</section>
<section class="band"><h2>6. Find how long it lasts</h2><p>The only way out of this circuit is the 50 Ω feed line. The resonator reaches it directly. The qubit reaches it through the resonator, so it lasts much longer.</p><div class="lab"><dl class="nums" id="ls"></dl><div class="ctl">${slide('Cc', 'Resonator to feed line', 1, 14, 0.1, ' fF')}</div></div>${quiz('loss')}${cell(4, 'Q is the frequency divided by the linewidth. Divide Q by 2πf and you have the lifetime.')}</section>
<section class="band tint"><h2>7. Design one to order</h2><p>Hit all three goals within 5%. Fix them in this order, because each change disturbs the ones before it a little. Then go round once more.</p><div class="studio"><div><h3 id="tot" aria-live="polite"></h3><div id="tg" style="margin-top:12px"></div></div><div class="ctl">${slide('CJ', 'Between the islands', 30, 120, 1, ' fF')}${slide('Cg', 'Qubit to resonator', 2, 25, 0.5, ' fF')}${slide('Cc', 'Resonator to feed line', 1, 14, 0.1, ' fF')}${slide('LJ', 'Junction inductance', 6, 14, 0.1, ' nH')}<div class="row"><button id="again">Start over</button><button id="good">Show one that works</button></div></div></div>${cell(5, 'Now do it in code. Put your numbers in the last line and run it. A separate calculation should agree with the page.')}
<div style="margin-top:36px"><h3>You can now do this in any notebook</h3><p>A research notebook does these seven steps with a library in place of the first three cells: parts and connections, a network, the difference across the junction, modes, chi matrix, Q, and a list of goals. The <a href="#read">next class</a> gives the names you will meet.</p></div>${foot(i)}</section>`;
  const el = $('ch'), lab = page;
  const mark = f => S.hits.map(k => k); let M, B;
  redraw = () => {
    const pole = (() => { // the jump lies between the modes: find where 1/Y passes zero
      let a = Math.min(M[0].f, M[1].f) + 1e-6, b = Math.max(M[0].f, M[1].f) - 1e-6; for (let n = 0; n < 60; n++) { const m = (a + b) / 2; if (floatAdmittance(P, m) > 0) a = m; else b = m; } return a; })();
    const seg = (a, b) => arr(400, t => { const f = a + (b - a) * t; return [f, Math.max(-9, Math.min(9, floatAdmittance(P, f)))]; });
    draw(el, { x: [3, 9], y: [-6, 6], xl: 'frequency, GHz', lines: [{ c: '--mute', dash: 1, p: [[3, 0], [9, 0]] }, { c: '--blue', p: seg(3, pole - 1e-4) }, { c: '--blue', p: seg(pole + 1e-4, 9) }] });
    const W = el.clientWidth || 600, x = f => 56 + (f - 3) / 6 * (W - 70), y = 14 + 280 / 2;
    el.insertAdjacentHTML('beforeend', S.hits.map(k => `<circle cx="${x(M[k].f)}" cy="${y}" r="8" fill="none" stroke="var(--red)" stroke-width="3"/><text class="ink" x="${x(M[k].f) + (k ? 14 : -14)}" y="${y + 26}" text-anchor="${k ? 'start' : 'end'}" stroke="var(--bg)" stroke-width="5" paint-order="stroke">${k ? 'resonator' : 'qubit'} ${f3(M[k].f)}</text>`).join(''));
  };
  const sync = () => {
    M = floatModes(P); B = blackBox(P, S.N, S.order, 5); const T = blackBox(P, 8, 10, 3);
    lab.querySelectorAll('[data-k]').forEach(e => { const v = P[e.dataset.k] ?? S[e.dataset.k]; if (+e.value !== v) e.value = v; e.previousElementSibling.textContent = v + e.dataset.u; });
    lab.querySelectorAll('[data-half]').forEach(b => b.setAttribute('aria-pressed', !!+b.dataset.half === P.half));
    lab.querySelectorAll('[data-sch]').forEach((d, n) => { d.innerHTML = schematic(P, n ? S.hot : -1); });
    lab.querySelector('[data-res]').textContent = P.half ? 'A half wave has two open ends, so the qubit and the feed line each get one. It looks like a larger capacitor, so it couples more weakly.' : 'A quarter wave has one open end, so the qubit and the feed line share it. The other end is grounded.';
    $('hit').textContent = S.hits.length === 2 ? 'Both found. The jump beside the resonator is not a mode of this port.' : S.hits.length ? 'One found, one to go.' : S.miss || 'None found yet.';
    const sh = M.map(m => m.phi ** 2 * m.f), tot = sh[0] + sh[1];
    $('mt').innerHTML = M.map((m, k) => `<tr><td>${k ? 'Resonator' : 'Qubit'}</td><td>${f3(m.f)} GHz</td><td>${m.phi.toFixed(4)}</td><td>${pct(sh[k] / tot)}</td></tr>`).join('');
    const n = v => Math.abs(v) < 0.05 ? v.toFixed(4) : f2(v), a = B.anh * 1000, x = B.chi * 1000;
    $('chi').innerHTML = `<span></span><b>qubit</b><b>resonator</b><b>qubit</b><i>${f1(a)}</i><i>${n(x)}</i><b>resonator</b><i>${n(x)}</i><i>${n(B.self * 1000)}</i>`;
    $('say').textContent = a > 0 ? 'The anharmonicity has the wrong sign. There are too few levels.' : `In MHz. The qubit’s second step is ${f1(-a)} MHz below its first. Exciting the qubit moves the resonator down by ${f2(-x)} MHz.`;
    $('lv').innerHTML = [['Qubit as an inductor', f3(M[0].f) + ' GHz'], ['Qubit with the cosine', f3(B.fq) + ' GHz'], ['Resonator, before and after', `${f3(M[1].f)}, ${f3(B.fr)}`]].map(([p, q]) => `<div><dt>${p}</dt><dd>${q}</dd></div>`).join('');
    const T1 = 1 / (2 * PI * M[0].kappa); // µs, with the linewidth in MHz
    $('ls').innerHTML = [['Resonator linewidth', f2(M[1].kappa) + ' MHz'], ['Resonator Q', Math.round(M[1].f * 1000 / M[1].kappa).toLocaleString('en-US')], ['Resonator lifetime', Math.round(1000 / (2 * PI * M[1].kappa)) + ' ns'], ['Qubit T₁ from the feed line', (T1 < 10 ? f1(T1) : Math.round(T1).toLocaleString('en-US')) + ' µs']].map(([p, q]) => `<div><dt>${p}</dt><dd>${q}</dd></div>`).join('');
    const g = LAB_GOALS.map(([, t, goal, get, fix, c]) => { const v = get(T), ok = Math.abs(v / goal - 1) < 0.05; return [ok, `<div class="t ${ok ? '' : 'no'}"><i aria-label="${ok ? 'pass' : 'fail'}">${ok ? '✓' : '✕'}</i><b>${t}</b><span class="v">${f2(v)} MHz, goal ${goal}</span>${ok ? '' : `<p>${fix} See <a href="#class-${c}">class ${c}</a>.</p>`}</div>`]; }), k = g.filter(r => r[0]).length;
    $('tot').textContent = k === 3 ? 'All three goals met' : `${k} of 3 goals met`; $('tg').innerHTML = g.map(r => r[1]).join('');
    keep(); redraw();
  };
  lab.oninput = e => { const k = e.target.dataset.k; if (!k) return; if (k in S) S[k] = +e.target.value; else P[k] = +e.target.value; sync(); };
  lab.querySelectorAll('[data-half]').forEach(b => { b.onclick = () => { P.half = !!+b.dataset.half; sync(); }; });
  lab.querySelectorAll('.wire').forEach(b => { b.onclick = () => { S.hot = +b.dataset.n; lab.querySelectorAll('.wire').forEach(q => q.setAttribute('aria-pressed', q === b)); sync(); }; });
  el.onclick = e => { const f = el._back(e.clientX - el.getBoundingClientRect().left), k = Math.abs(f - M[0].f) < Math.abs(f - M[1].f) ? 0 : 1; if (Math.abs(f - M[k].f) < 0.18) { if (!S.hits.includes(k)) S.hits.push(k); S.miss = ''; } else S.miss = 'Not there. Look for the line passing zero from below.'; sync(); };
  $('show').onclick = () => { S.hits = [0, 1]; sync(); };
  $('again').onclick = () => { Object.assign(P, LAB_START); sync(); }; $('good').onclick = () => { Object.assign(P, LAB_START, LAB_ANSWER); sync(); };
  wireMc(lab, LAB_QUIZ, 'lab');
  wireCells(lab); sync();
}
if (typeof module !== 'undefined') module.exports = { LAB_CODE };
