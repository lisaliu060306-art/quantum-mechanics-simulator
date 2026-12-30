// Runs the course's Python in the background, so a slow cell never freezes the page. Pyodide and NumPy are in the python folder.
import { loadPyodide } from './python/pyodide.mjs';
const NUMPY = 'numpy-2.6.0-cp314-cp314-pyemscripten_2026_0_wasm32.whl';
const spaces = {}; // one set of names per notebook: the course, and the circuit lab
const ready = (async () => {
  const py = await loadPyodide({ indexURL: new URL('./python/', import.meta.url).href });
  await py.loadPackage(new URL('./python/' + NUMPY, import.meta.url).href, { messageCallback() {}, checkIntegrity: false });
  await py.runPythonAsync('import numpy');
  return py;
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e) }));
let queue = Promise.resolve();
onmessage = ({ data: { id, space, before, name, code } }) => { queue = queue.then(async () => {
  let py, out = [], size = 0; try { py = await ready; } catch { return; }
  const s = spaces[space] ||= { names: py.globals.get('dict')(), done: new Set() };
  s.names.set('__name__', '__main__');
  const quiet = { batched() {} }, loud = { batched(t) { size += t.length; if (size < 20000) out.push(t); } };
  try {
    py.setStdout(quiet); py.setStderr(quiet);
    for (const [n, c] of before) if (!s.done.has(n)) { py.runPython(c, { globals: s.names, filename: 'an earlier class' }); s.done.add(n); }
    py.setStdout(loud); py.setStderr(loud);
    py.runPython(code, { globals: s.names, filename: 'your cell' }); s.done.add(name);
    postMessage({ id, out: out.join('\n') + (size >= 20000 ? '\n… the rest is cut off' : '') });
  } catch (e) {
    const t = String(e.message).trim().split('\n'), line = [...String(e.message).matchAll(/File "your cell", line (\d+)/g)].pop();
    postMessage({ id, out: out.join('\n'), error: t.at(-1), line: line && +line[1] });
  }
}); };
