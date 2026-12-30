'use strict';
// Code cells that run on the page. cellHtml() draws one, wireCells() makes it work.
const CELLS = {}, PyRun = (() => {
  let worker = null, up = false, broken = null, next = 1; const waiting = new Map(), listeners = new Set();
  const start = () => {
    if (worker) return; up = false; broken = null;
    try { worker = new Worker(new URL('py-worker.js', document.baseURI), { type: 'module' }); } catch { broken = 'blocked'; return; }
    worker.onmessage = ({ data }) => { if (data.ready) { up = true; listeners.forEach(f => f()); } else if (data.failed) fail(); else { waiting.get(data.id)?.(data); waiting.delete(data.id); } };
    worker.onerror = fail;
  };
  const fail = () => { broken = 'blocked'; worker?.terminate(); worker = null; waiting.forEach(f => f({ out: '', error: 'offline' })); waiting.clear(); };
  return {
    get ready() { return up; }, onready: f => listeners.add(f),
    run(job) { start(); if (broken) return Promise.resolve({ out: '', error: 'offline' }); return new Promise(ok => { const id = next++; waiting.set(id, ok); worker.postMessage({ id, ...job }); }); },
    stop() { worker?.terminate(); worker = null; up = false; waiting.forEach(f => f({ out: '', error: 'stopped' })); waiting.clear(); }
  };
})();
const escCell = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// key: a name for saving edits. space: cells in one space share their names. before: [[name, code]] to run first. out: what it prints when unchanged.
function cellHtml({ key, space, before = [], code, out = '', label }) {
  const en = code; code = I18N.py(en); CELLS[key] = { space, before, code, en };
  const mine = (saved.code || {})[key] ?? code;
  return `<div class="cell" data-cell="${key}"><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${label}" rows="${mine.split('\n').length}">${escCell(mine)}</textarea><div class="row"><button class="main" data-do="run">Run</button><button data-do="reset"${mine === code ? ' hidden' : ''}>Undo my changes</button><span class="mute" aria-live="polite"></span></div><pre class="out"${out ? '' : ' hidden'}><code>${escCell(out)}</code></pre></div>`;
}
const HELP = [[/^NameError: name '(\w+)'/, m => `Python does not know “${m[1]}” yet. Check the spelling, or run the cell above first.`], [/^SyntaxError|^IndentationError/, () => 'Python could not read this line. Look for a missing bracket, comma, colon or quote, here or just above.'], [/^ZeroDivisionError/, () => 'Something divided by zero.'], [/^TypeError/, () => 'Two things of the wrong kind were combined, such as a number and a piece of text.']];
// Switching language swaps the comments in cells that have not been edited.
addEventListener('langchange', () => document.querySelectorAll('.cell[data-cell]').forEach(el => { const c = CELLS[el.dataset.cell], t = el.querySelector('textarea'), same = t.value === c.code; c.code = I18N.py(c.en); if (same) t.value = c.code; }));
function wireCells(root) {
  const fit = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
  root.querySelectorAll('.cell').forEach(el => {
    const key = el.dataset.cell, c = CELLS[key], t = el.querySelector('textarea'), msg = el.querySelector('[aria-live]'), run = el.querySelector('[data-do=run]'), reset = el.querySelector('[data-do=reset]'), pre = el.querySelector('pre');
    let busy = false;
    fit(t);
    const changed = () => { saved.code = saved.code || {}; if (t.value === c.code) delete saved.code[key]; else saved.code[key] = t.value; reset.hidden = t.value === c.code; keep(); };
    t.oninput = () => { fit(t); changed(); };
    t.onkeydown = e => { if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); if (!busy) go(); } };
    reset.onclick = () => { t.value = c.code; fit(t); changed(); };
    const go = async () => {
      busy = true; run.textContent = 'Stop'; msg.textContent = PyRun.ready ? 'Running' : 'Starting Python. The first time takes a moment, because it downloads about 19 MB.';
      const r = await PyRun.run({ space: c.space, before: c.before, name: key, code: t.value });
      busy = false; run.textContent = 'Run'; msg.textContent = ''; pre.hidden = false;
      if (r.error === 'offline') { pre.hidden = !pre.textContent; msg.textContent = 'Python could not start here. Open this page on the live site in a recent browser and try again.'; return; }
      if (r.error === 'stopped') { msg.textContent = 'Stopped. Names from earlier cells are cleared, and will be made again when you press Run.'; return; }
      pre.firstChild.textContent = [r.out, r.error && `${r.line ? `Line ${r.line}: ` : ''}${r.error}`].filter(Boolean).join('\n') || 'It ran, and printed nothing. Use print(...) to see a value.';
      pre.classList.toggle('bad', !!r.error);
      if (r.error) { const h = HELP.find(([p]) => p.test(r.error)); if (h) msg.textContent = h[1](h[0].exec(r.error)); }
    };
    run.onclick = () => busy ? PyRun.stop() : go();
  });
}
