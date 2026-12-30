{
const page = document.getElementById('page'), $ = id => document.getElementById(id), KEY = 'qchip-course-v1';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
let saved = { right: {}, design: { ...START_DESIGN } };
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) saved = { right: o.right || {}, design: { ...START_DESIGN, ...o.design } }; } catch { /* a private window: progress lasts until the page closes */ }
const sub = t => esc(t).replace(/([EI])_([JCc])/g, '$1<sub>$2</sub>');
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* same */ } };
const score = i => LESSONS[i].quiz.filter((_, k) => saved.right[`${i}-${k}`]).length;
const NB = 'https://colab.research.google.com/github/lisaliu060306-art/quantum-mechanics-simulator/blob/main/notebooks/';
const EXTRA = [['read', 'Read any research notebook'], ['studio', 'Design your own chip']];

// ---- charts ----
const W0 = el => el.clientWidth || 600;
function draw(el, c, hover) {
  const W = W0(el), txt = (x, y, t, a = 'start', k = '') => `<text ${k} x="${x}" y="${y}" text-anchor="${a}" stroke="var(--bg)" stroke-width="5" paint-order="stroke">${t}</text>`;
  if (c.bars) { // horizontal bars
    const hi = Math.max(...c.bars.map(b => b[1])), H = c.bars.length * 64 + 34; el.setAttribute('height', H);
    el.innerHTML = c.bars.map(([n, v, t], i) => `<rect x="0" y="${i * 64 + 26}" width="${Math.max(3, v / hi * (W - 90))}" height="22" rx="4" fill="var(${v === hi ? '--red' : '--blue'})"/>` + txt(0, i * 64 + 18, n, 'start', 'class="ink"') + txt(Math.max(3, v / hi * (W - 90)) + 10, i * 64 + 42, t)).join('') + txt(0, H - 6, c.xl); return;
  }
  const H = 340, L = 56, R = 14, B = 46, T = 14, [x0, x1] = c.x, [y0, y1] = c.y; el.setAttribute('height', H);
  const x = v => L + (v - x0) / (x1 - x0) * (W - L - R), y = v => H - B - (v - y0) / (y1 - y0) * (H - B - T);
  const ticks = (a, b, n) => { const r = (b - a) / n, m = 10 ** Math.floor(Math.log10(r)), s = [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= r), o = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + 1e-9; v += s) o.push(+v.toPrecision(6)); return o; };
  let s = ticks(y0, y1, 5).map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  s += ticks(x0, x1, W < 480 ? 4 : 7).map(v => `<text x="${x(v)}" y="${H - B + 20}" text-anchor="middle">${v}</text>`).join('') + `<text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${c.xl}</text>`;
  if (c.at !== undefined) s += `<line x1="${x(c.at)}" x2="${x(c.at)}" y1="${T}" y2="${H - B}" stroke="var(--red)" stroke-dasharray="3 4"/>`;
  s += `<clipPath id="cp"><rect x="${L}" y="${T - 4}" width="${W - L - R}" height="${H - B - T + 6}"/></clipPath><g clip-path="url(#cp)">`;
  for (const l of c.lines) s += `<path d="M${l.p.map(([a, b]) => `${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join('L')}" fill="none" stroke="var(${l.c})" stroke-width="${l.dash ? 2 : 2.5}" stroke-linejoin="round" ${l.dash ? 'stroke-dasharray="6 5"' : ''}/>`;
  s += '</g>';
  for (const l of c.lines) if (l.tag) { const p = l.p.at(-1); s += txt(Math.min(x(p[0]), W - R) - 6, y(p[1]) - 8, l.tag, 'end'); }
  const at = hover ?? c.at;
  if (at !== undefined && at !== null) for (const l of c.lines) if (!l.dash || hover) { let b = null; for (let i = 1; i < l.p.length; i++) if (l.p[i - 1][0] <= at && l.p[i][0] >= at) { const [p, q] = [l.p[i - 1], l.p[i]]; b = p[1] + (q[1] - p[1]) * (at - p[0]) / (q[0] - p[0] || 1); break; } if (b !== null && b >= y0 && b <= y1) s += `<circle cx="${x(at)}" cy="${y(b)}" r="5" fill="var(${l.c})" stroke="var(--bg)" stroke-width="2"/>` + (hover !== undefined && hover !== null ? txt(x(at) + (x(at) > W * 0.7 ? -10 : 10), y(b) - 8, +b.toPrecision(3), x(at) > W * 0.7 ? 'end' : 'start', 'class="ink"') : ''); }
  if (c.arrows) { // the two amplitudes, head to tail
    const k = W < 480 ? 58 : 84, ox = L + 26, oy = H - B - 60, [a, b] = c.arrows, P = [[0, 0], a, [a[0] + b[0], a[1] + b[1]]].map(([u, v]) => [ox + u * k * 1.2, oy - v * k * 1.2]);
    const ar = (p, q, col, w) => { const t = Math.atan2(q[1] - p[1], q[0] - p[0]), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l < 2 ? '' : `<path d="M${p}L${q}M${q[0] - 9 * Math.cos(t - 0.45)} ${q[1] - 9 * Math.sin(t - 0.45)}L${q}L${q[0] - 9 * Math.cos(t + 0.45)} ${q[1] - 9 * Math.sin(t + 0.45)}" fill="none" stroke="var(${col})" stroke-width="${w}"/>`; };
    s += `<g>${ar(P[0], P[1], '--ink', 2)}${ar(P[1], P[2], '--ink', 2)}${ar(P[0], P[2], '--red', 3)}</g>`;
  }
  el.innerHTML = s;
  el._back = px => Math.max(x0, Math.min(x1, x0 + (px - L) / (W - L - R) * (x1 - x0)));
}
const legend = c => (c.lines || []).filter(l => l.n).length < 2 ? '' : c.lines.filter(l => l.n).map(l => `<span><i class="${l.dash ? 'd' : ''}" style="border-color:var(${l.c})"></i>${l.n}</span>`).join('');
let redraw = () => {};

// ---- pages ----
const go = i => i < LESSONS.length ? [`#class-${i + 1}`, LESSONS[i].title] : i - LESSONS.length < EXTRA.length ? ['#' + EXTRA[i - LESSONS.length][0], EXTRA[i - LESSONS.length][1]] : null;
const foot = i => { const a = i > 0 ? go(i - 1) : null, b = go(i + 1); return `<div class="foot">${a ? `<a class="btn" href="${a[0]}">Back: ${a[1]}</a>` : '<a class="btn" href="#start">All classes</a>'}${b ? `<a class="btn main" href="${b[0]}">Next: ${b[1]}</a>` : '<a class="btn" href="#start">All classes</a>'}</div>`; };
function home() {
  const done = LESSONS.reduce((s, _, i) => s + score(i), 0), all = LESSONS.reduce((s, l) => s + l.quiz.length, 0), next = LESSONS.findIndex((l, i) => score(i) < l.quiz.length), parts = [...new Set(LESSONS.map(l => l.part))];
  const [href] = go(next < 0 ? LESSONS.length : next);
  page.innerHTML = `<header class="hero"><div class="in"><div><h1>Design a quantum chip, starting from zero</h1><p>You need school algebra and nothing else. By the end you will have designed a dual-rail qubit, checked it against nine targets, and written its layout file yourself.</p><div class="row" style="margin-top:24px"><a class="btn main" href="${href}">${done ? 'Continue' : 'Start class 1'}</a><a class="btn" href="#studio">Open the design studio</a></div><p class="mute">${done} of ${all} questions answered. Your progress stays in this browser.</p></div><div>${chipSvg(GOOD_DESIGN, quarter(GOOD_DESIGN.fr))}</div></div></header>
<section class="band"><h2>The classes</h2><div class="plan">${parts.map(p => `<div><h3>${p}</h3><ol>${LESSONS.map((l, i) => l.part === p ? `<li><a href="#class-${i + 1}"><span>${i + 1}</span><span>${l.title}</span><span>${score(i) === l.quiz.length ? 'Done ✓' : score(i) ? `${score(i)} of ${l.quiz.length}` : ''}</span></a></li>` : '').join('')}</ol></div>`).join('')}<div><h3>On your own</h3><ol>${EXTRA.map(([h, t], k) => `<li><a href="#${h}"><span>${LESSONS.length + 1 + k}</span><span>${t}</span><span></span></a></li>`).join('')}</ol></div></div></section>
<section class="band tint"><h2>How to study</h2><div class="plan"><div><h3>In each class</h3><p>Read the idea. Move every control in the lab until nothing surprises you. Then run the code and do the task before you open the solution. The three questions tell you whether it stuck.</p></div><div><h3>The notebooks</h3><p><a href="${NB}course.ipynb">The course notebook</a> has every class’s code and an empty cell for each task. <a href="${NB}design-your-chip.ipynb">The chip notebook</a> turns your design into a layout file. Both open in Google Colab, with nothing to install.</p></div></div></section>`;
}
function lesson(i) {
  const l = LESSONS[i], S = Object.fromEntries(l.controls.map(c => [c[0], c[5]]));
  page.innerHTML = `<section class="band idea"><p class="mute" style="margin:0 0 12px"><a href="#start">All classes</a> · Class ${i + 1} of ${LESSONS.length + EXTRA.length}</p><h1>${l.title}</h1><p>${l.goal}</p></section>
<section class="band tint"><h2>Try it</h2><div class="lab"><div><svg id="ch" role="img" aria-label="${l.title}"></svg><div class="legend" id="lg"></div><dl class="nums" id="out"></dl><p class="mute">${l.note}</p></div><div class="ctl" id="ct">${l.controls.map(([id, n, a, b, st]) => `<label for="k-${id}"><span>${n}</span><output id="o-${id}"></output><input type="range" id="k-${id}" min="${a}" max="${b}" step="${st}" value="${S[id]}"></label>`).join('')}</div></div></section>
<section class="band idea"><h2>The idea</h2>${l.idea.map(p => `<p>${p}</p>`).join('')}</section>
<section class="band tint"><h2>In Python</h2><div class="code"><div><pre><code>${esc(l.code)}</code></pre><p class="mute">Prints</p><pre><code>${esc(OUTPUTS[i][0])}</code></pre></div><div><h3>How it works</h3><p>${l.explain}</p><h3 style="margin-top:28px">Your turn</h3><p>${l.task}</p><p><a href="${NB}course.ipynb">Open the course notebook</a></p><details><summary>Show a solution</summary><pre><code>${esc(l.sol)}</code></pre><p class="mute">Prints</p><pre><code>${esc(OUTPUTS[i][1])}</code></pre></details></div></div></section>
<section class="band"><h2>Check yourself</h2><div id="qs">${l.quiz.map(([q], k) => `<div class="q"><p><label for="q${k}" style="display:inline;font-size:inherit">${sub(q)}</label></p><form data-k="${k}"><input type="text" inputmode="decimal" id="q${k}" placeholder="a number" autocomplete="off"><button>Check</button><output id="a${k}"></output></form></div>`).join('')}</div>${foot(i)}</section>`;
  let hover; const el = $('ch');
  redraw = () => { const c = l.chart(S); draw(el, c, hover); $('lg').innerHTML = legend(c); };
  const sync = () => { for (const [id, , , , , , u] of l.controls) $('o-' + id).textContent = S[id] + u; $('out').innerHTML = l.out(S).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); redraw(); };
  for (const [id] of l.controls) $('k-' + id).oninput = e => { S[id] = +e.target.value; sync(); };
  el.onpointermove = e => { if (el._back) { hover = el._back(e.clientX - el.getBoundingClientRect().left); redraw(); } }; el.onpointerleave = () => { hover = undefined; redraw(); };
  const tell = (k, ok, v) => { $('a' + k).innerHTML = ok ? `<b>Right.</b> ${sub(l.quiz[k][3])}` : Number.isFinite(v) ? '<b>Not yet.</b> Go back to the idea above and try again.' : 'Type a number, such as 0.25.'; };
  l.quiz.forEach((_, k) => { if (saved.right[`${i}-${k}`]) { $('q' + k).value = saved.right[`${i}-${k}`]; tell(k, true); } });
  $('qs').addEventListener('submit', e => { e.preventDefault(); const k = +e.target.dataset.k, t = $('q' + k).value.trim().replace('−', '-').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(',', '.'), v = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? +t : NaN, ok = Math.abs(v - l.quiz[k][1]()) <= l.quiz[k][2] + 1e-9; if (ok) { saved.right[`${i}-${k}`] = $('q' + k).value.trim(); keep(); } tell(k, ok, v); });
  sync();
}
const WORDS = [['import qutip as qt', 'Loads QuTiP, the usual library for quantum simulation. After that, everything from it starts with <code>qt.</code>'], ['qt.basis(3, 1)', 'A state with one photon, in a mode that keeps three levels. Same as our <code>one</code>, with an extra level.'], ['qt.destroy(3)', 'The operator that removes a photon. Often called <code>a</code> or <code>b</code>.'], ['qt.tensor(A, B)', 'Joins two parts into one system. NumPy’s name for it is <code>np.kron</code>. The order matters, and it must be the same everywhere.'], ['a.dag() * a', 'Counts photons. <code>.dag()</code> is the conjugate transpose.'], ['a.dag() * b + a * b.dag()', 'A photon hops between two modes. Its size is the coupling g.'], ['H0, H1, H_drive', 'Hamiltonians. A list such as <code>[H0, [H1, pulse]]</code> means H1 is switched by the function or array <code>pulse</code>.'], ['c_ops', 'What the environment can do: usually <code>np.sqrt(1/T1) * a</code> for loss.'], ['qt.sesolve, qt.mesolve', 'Follow the state in time, without and with <code>c_ops</code>.'], ['e_ops, result.expect', 'What to record at each time, and where the recorded numbers end up.'], ['H.eigenstates()', 'Energy levels and their states. Differences between levels are the frequencies you would measure.'], ['chi, kappa, g, alpha, delta', 'Dispersive shift, linewidth, coupling, anharmonicity, detuning. Check whether each includes 2π.'], ['fidelity, leakage, erasure', 'How close to the target, how much left the qubit’s two states, and how often the photon was lost.']];
function reading() {
  const i = LESSONS.length;
  page.innerHTML = `<section class="band idea"><p class="mute" style="margin:0 0 12px"><a href="#start">All classes</a> · Class ${i + 1} of ${i + 2}</p><h1>Read any research notebook</h1><p>Someone else’s notebook looks like a wall of code. It is nearly always the same five steps in the same order. Find them, and you can finish it.</p></section>
<section class="band tint"><h2>The five steps</h2><div class="plan"><div><h3>1. Numbers</h3><p>A block of settings: frequencies, couplings, T<sub>1</sub>. Write down the unit of each one. Look for <code>2*np.pi</code>, because half of all mistakes live there.</p></div><div><h3>2. Building blocks</h3><p>States and operators for each part, joined with <code>tensor</code>. Work out how many levels each part keeps and what order the parts are in.</p></div><div><h3>3. The Hamiltonian</h3><p>Match each term to a picture: a level, a hop, or a drive. If you can say every term aloud, you understand the physics.</p></div><div><h3>4. The run</h3><p>A solver, a list of times and a starting state. Ask what is allowed to go wrong, which is usually in <code>c_ops</code>.</p></div><div><h3>5. The result</h3><p>A plot or a number. Before running the cell, say what you expect. If you are wrong, that is the part to learn.</p></div><div><h3>Then finish it</h3><p>Run all cells once, unchanged. Change one number at a time. Set every loss to zero and check that the answer becomes perfect. Only then fill in what is missing.</p></div></div></section>
<section class="band"><h2>Words you will meet</h2><dl class="words">${WORDS.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${b}</dd>`).join('')}</dl></section>
<section class="band tint"><h2>When a cell fails</h2><div class="plan"><div><h3>NameError</h3><p>You skipped a cell above. Choose <b>Run all</b> from the top.</p></div><div><h3>ModuleNotFoundError</h3><p>A library is missing. Run <code>%pip install qutip</code>, or whatever name it gives, in a new cell.</p></div><div><h3>Incompatible dimensions</h3><p>Two operators were joined in a different order, or keep different numbers of levels. Print <code>.dims</code> for each.</p></div><div><h3>The plot looks wrong</h3><p>Check for a missing 2π, or MHz mixed with ns. A swap that takes 6.28 times too long is a missing 2π.</p></div></div>${foot(i)}</section>`;
  redraw = () => {};
}
let build = null;
function studio() {
  const i = LESSONS.length + 1, P = saved.design;
  page.innerHTML = `<section class="band idea"><p class="mute" style="margin:0 0 12px"><a href="#start">All classes</a> · Class ${i + 1} of ${i + 1}</p><h1>Design your own chip</h1><p>This dual-rail chip fails some of its targets. Change it until all nine pass. Each target says what to change and which class explains it.</p></section>
<section class="band tint"><div class="studio" style="margin-top:0"><div><div id="lay"></div><p class="mute">A sketch to show how the parts connect. The resonator is folded to its true length. The size of the islands is only a guide, because their capacitance has to come from a field solver.</p><h2 id="tot" style="margin-top:36px" aria-live="polite"></h2><div id="tg" style="margin-top:12px"></div></div>
<div class="ctl">${KNOBS.map(([id, n, a, b, st]) => `<label for="d-${id}"><span>${n}</span><output id="do-${id}"></output><input type="range" id="d-${id}" min="${a}" max="${b}" step="${st}"></label>`).join('')}<div class="row"><button id="reset">Start over</button><button id="good">Show one that works</button></div></div></div></section>
<section class="band"><h2>Now build 200 of them</h2><p>No two junctions come out the same. A rail with a slightly different resistance has a different frequency, and the pair falls out of tune.</p><div class="lab"><div><svg id="yl" role="img" aria-label="How far apart the two rails are on 200 chips"></svg><p id="yt" style="font-size:19px"></p></div><div class="ctl"><label for="sp"><span>Junction spread</span><output id="o-sp"></output><input type="range" id="sp" min="0.1" max="5" step="0.1" value="1.5"></label><button id="again">Build another 200</button><p class="mute">Teams fix this in two ways. They trim junctions with a laser after making them, or they give one rail a SQUID so it can be tuned with flux, as in class 8.</p></div></div></section>
<section class="band tint"><h2>Turn it into a layout file</h2><p>Copy your design and paste it into the first cell of <a href="${NB}design-your-chip.ipynb">the chip notebook</a>. It repeats the calculations in Python, draws every shape, checks the spacing and writes a GDS file, the format chip factories read.</p><pre style="margin-top:20px"><code id="py"></code></pre><div class="row" style="margin-top:14px"><button id="copy" class="main">Copy my design</button><span id="cp2" class="mute" aria-live="polite"></span></div></section>
<section class="band"><h2>Before anyone makes it</h2><p>This is a first design, worked out from circuit formulas. A real chip needs four more steps.</p><div class="plan"><div><h3>Extract the capacitances</h3><p>A field solver computes the real capacitance matrix from the shapes. Resize the islands until it matches your numbers. <a href="https://arxiv.org/abs/2511.01220">Palace</a> is an open-source solver.</p></div><div><h3>Simulate the resonator</h3><p>The same kind of solver gives its true frequency and coupling Q. Adjust the length and the distance to the feed line.</p></div><div><h3>Follow the factory’s rules</h3><p>Every fabrication line has its own smallest gap, layer list and junction recipe. Ask for their design rules before drawing the final version.</p></div><div><h3>Have it reviewed</h3><p>Show the layout and your numbers to someone who has made chips. <a href="https://qiskit-community.github.io/qiskit-metal">Quantum Metal</a> is a free tool made for this kind of layout.</p></div></div>
<h2 style="margin-top:64px">Where to read next</h2><ul><li><h3><a href="https://arxiv.org/abs/1904.06560">A quantum engineer’s guide to superconducting qubits</a></h3><p>Krantz and colleagues. The best second course after this one.</p></li><li><h3><a href="https://arxiv.org/abs/2411.16967">A review of design concerns in superconducting quantum circuits</a></h3><p>What to worry about on a real chip, collected in one place.</p></li><li><h3><a href="https://arxiv.org/abs/2604.16292">Fast erasure checks with matched readout</a></h3><p>The experiment behind the resonator in this design.</p></li></ul>${foot(i)}</section>`;
  let D, sp = 1.5;
  const sync = () => {
    D = design(P); const j = judge(P, D), n = j.filter(t => t[2]).length;
    for (const [id, , , , , f] of KNOBS) { $('d-' + id).value = P[id]; $('do-' + id).textContent = f(P[id]); }
    $('lay').innerHTML = chipSvg(P, D.len); $('tot').textContent = n === 9 ? 'All nine targets pass' : `${n} of 9 targets pass`;
    $('tg').innerHTML = j.map(([t, v, ok, aim, fix, c]) => `<div class="t ${ok ? '' : 'no'}"><i aria-label="${ok ? 'pass' : 'fail'}">${ok ? '✓' : '✕'}</i><b>${t}</b><span class="v">${v}</span>${ok ? '' : `<p>Aim for ${aim}. ${fix} See <a href="#class-${c}">class ${c}</a>.</p>`}</div>`).join('');
    $('py').textContent = `design = dict(\n    RA=${P.RA}, RB=${P.RB},          # junction resistances, kOhm\n    CA=${P.CA}, CB=${P.CB}, Cc=${P.Cc},   # to ground, and between the rails, fF\n    GA=${P.GA}, GB=${P.GB},            # each rail to the resonator, fF\n    fr=${P.fr},                  # resonator, GHz\n    Qc=${P.Qc}, Qi=${P.Qi},\n)`;
    keep(); chips();
  };
  const chips = () => { // frequency goes as the square root of 1/R, apart from the fixed anharmonic part
    const nrm = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * PI * Math.random()), f = (f0, a) => (f0 - a) / Math.sqrt(Math.max(0.5, 1 + nrm() * sp / 100)) + a, lim = 0.1 / Math.sqrt(0.99) * 2 * D.g * 1000;
    const v = Array.from({ length: 200 }, () => (f(D.fa, D.aa) - f(D.fb, D.ab)) * 1000), ok = v.filter(x => Math.abs(x) <= lim).length;
    build = { v, lim }; $('o-sp').textContent = sp.toFixed(1) + '%'; $('yt').textContent = `${ok} of 200 chips have rails in tune, within ${lim.toFixed(0)} MHz.`; redraw();
  };
  redraw = () => { const el = $('yl'), W = W0(el), H = 250, M = Math.max(60, ...build.v.map(Math.abs)) * 1.05, x = v => W / 2 + v / M * (W / 2 - 10), n = 41, b = Array(n).fill(0); el.setAttribute('height', H); let s = `<rect x="${x(-build.lim)}" y="0" width="${x(build.lim) - x(-build.lim)}" height="${H - 40}" fill="var(--blue)" opacity=".14"/>`; const bin = v => Math.min(n - 1, Math.floor((v + M) / (2 * M) * n)); build.v.forEach(v => b[bin(v)]++); const top = Math.max(...b), rr = Math.min(6, (W - 20) / n / 2.4, (H - 60) / top / 2.1), c = Array(n).fill(0); for (const v of build.v) { const k = bin(v), y = H - 46 - c[k]++ * Math.min(rr * 2.1, (H - 60) / top); s += `<circle cx="${x(-M + (k + 0.5) * 2 * M / n)}" cy="${y}" r="${rr}" fill="var(${Math.abs(v) <= build.lim ? '--blue' : '--red'})"/>`; } s += `<line x1="0" x2="${W}" y1="${H - 38}" y2="${H - 38}" stroke="var(--line)"/>` + [-1, 0, 1].map(k => `<text x="${x(k * M * 0.8)}" y="${H - 20}" text-anchor="middle">${Math.round(k * M * 0.8)}</text>`).join('') + `<text x="${W / 2}" y="${H - 3}" text-anchor="middle">rail A minus rail B, MHz</text>`; el.innerHTML = s; };
  for (const [id] of KNOBS) $('d-' + id).oninput = e => { P[id] = +e.target.value; sync(); };
  $('reset').onclick = () => { Object.assign(P, START_DESIGN); sync(); }; $('good').onclick = () => { Object.assign(P, GOOD_DESIGN); sync(); };
  $('sp').oninput = e => { sp = +e.target.value; chips(); }; $('again').onclick = chips;
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('py').textContent); $('cp2').textContent = 'Copied.'; } catch { $('cp2').textContent = 'Copying was blocked. Select the text above instead.'; } };
  sync();
}
function route(first) {
  const h = location.hash.slice(1), m = /^class-(\d+)$/.exec(h), n = m ? +m[1] : 0; redraw = () => {};
  if (n >= 1 && n <= LESSONS.length) lesson(n - 1); else if (h === 'read' || n === LESSONS.length + 1) reading(); else if (h === 'studio' || n === LESSONS.length + 2) studio(); else home();
  document.title = (page.querySelector('h1').textContent) + (h && h !== 'start' ? ' · Quantum chip course' : ''); if (first !== true) scrollTo(0, 0);
}
addEventListener('hashchange', route); route(true);
let wide = document.body.clientWidth; new ResizeObserver(() => { if (document.body.clientWidth !== wide) { wide = document.body.clientWidth; redraw(); } }).observe(document.body);
}
