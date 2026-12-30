'use strict';
// English and Mandarin (Simplified Chinese) for every page. The pages are written in English. This file adds the switch and,
// in Mandarin, swaps each piece of text for its translation, including text the page writes later. The translations are in zh-*.js.
// A translation is keyed by the English HTML of its paragraph, label or button. {} in a key matches anything, {#} matches a number, and {1}, {2}... put them back.
// Text with no translation stays in English. Elements inside <pre class="out"> are program output and are never touched.
const I18N = (() => {
  const exact = new Map(), patterns = [], tidy = s => s.replace(/\s+/g, ' ').trim();
  const add = d => {
    for (const [k, v] of Object.entries(d)) {
      if (!/\{#?\}/.test(k)) { exact.set(k, v); continue; }
      patterns.push([new RegExp('^' + k.split(/(\{#?\})/).map(p => p === '{}' ? '(.+?)' : p === '{#}' ? '([-−+\\d.,]+)' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') + '$'), v, k.length]);
    }
    patterns.sort((a, b) => b[2] - a[2]); // the most specific pattern wins
  };
  // The translation of a piece of English, or null.
  const find = s => {
    const k = tidy(s); if (!/[A-Za-z]{2}/.test(k)) return null;
    if (exact.has(k)) return exact.get(k);
    for (const [re, v] of patterns) { const m = re.exec(k); if (m) return v.replace(/\{(\d)\}/g, (_, n) => find(m[n]) ?? m[n]); }
    return null;
  };
  // Python: only the comments are translated.
  const code = s => s.split('\n').map(l => l.replace(/(^|\s)# (.+)$/, (all, a, c) => { const t = find('# ' + c); return t ? a + t : all; })).join('\n');
  return { add, find, code };
})();
if (typeof module !== 'undefined') module.exports = I18N;
else {
  const root = document.documentElement, LANG_KEY = 'qsim-lang', asked = new URLSearchParams(location.search).get('lang');
  const remember = v => { try { localStorage.setItem(LANG_KEY, v); } catch { /* a private window: the choice lasts until the page closes */ } };
  if (asked === 'zh' || asked === 'en') remember(asked);
  I18N.lang = asked === 'zh' || asked === 'en' ? asked : (() => { try { return localStorage.getItem(LANG_KEY) === 'zh' ? 'zh' : 'en'; } catch { return 'en'; } })();
  // For text drawn on a canvas, and for code cells.
  I18N.tr = s => I18N.lang === 'zh' ? I18N.find(s) ?? s : s;
  I18N.py = s => I18N.lang === 'zh' ? I18N.code(s) : s;

  const INLINE = new Set(['A', 'B', 'I', 'EM', 'SUB', 'SUP', 'CODE']), ATTRS = ['aria-label', 'placeholder', 'alt'];
  const was = new WeakMap(); // node -> { en, zh }: what the page wrote, and what is shown instead
  const missing = I18N.missing = new Set();
  const swap = (node, get, set, turn) => { // set the right language on one piece of text
    const now = get(), old = was.get(node), en = old && old.zh === now ? old.en : now;
    if (I18N.lang === 'en') { if (en !== now) set(en); was.delete(node); return; }
    const zh = turn(en);
    if (zh === null || zh === en) { was.delete(node); if (en !== now) set(en); if (zh === null && /[A-Za-z]{2}/.test(en)) missing.add(tidyKey(en)); return; }
    if (zh !== now) set(zh); was.set(node, { en, zh: get() });
  };
  const tidyKey = s => s.replace(/\s+/g, ' ').trim();
  const whole = el => { // true when an element is one piece of text, with nothing inside but simple formatting
    let text = false; for (const c of el.childNodes) if (c.nodeType === 3 && c.data.trim()) text = true;
    return (text || was.has(el)) && [...el.querySelectorAll('*')].every(e => INLINE.has(e.tagName) && !e.id && e.textContent);
  };
  const visit = el => {
    if (el.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|CANVAS|LINK|META)$/i.test(el.tagName) || el.matches('.out, .lang')) return;
    for (const a of ATTRS) if (el.hasAttribute(a)) { const key = attrKey(el, a); swap(key, () => el.getAttribute(a), v => el.setAttribute(a, v), I18N.find); }
    if (el.tagName === 'PRE') { const c = el.firstElementChild || el; swap(c, () => c.textContent, v => { c.textContent = v; }, I18N.code); return; }
    if (el.tagName === 'CODE') return;
    if (whole(el)) { swap(el, () => el.innerHTML, v => { el.innerHTML = v; }, I18N.find); return; }
    for (const c of [...el.childNodes]) if (c.nodeType === 3) { if (c.data.trim()) swap(c, () => c.data, v => { c.data = v; }, I18N.find); } else visit(c);
  };
  const keys = new WeakMap(), attrKey = (el, a) => { let o = keys.get(el); if (!o) keys.set(el, o = {}); return o[a] ||= {}; };

  const see = new MutationObserver(list => {
    if (I18N.lang === 'en') return;
    const todo = new Set();
    for (const m of list) { let el = m.target.nodeType === 1 ? m.target : m.target.parentElement; while (el && INLINE.has(el.tagName) && el.parentElement) el = el.parentElement; if (el && el.isConnected) todo.add(el); }
    todo.forEach(visit); see.takeRecords(); // drop the changes made here
  });
  // Mandarin headings get a matching serif, a little more line height, and weight in place of italics.
  const css = document.createElement('style');
  css.textContent = `.lang{margin:0;min-height:36px;padding:0 14px;font:600 14px "Instrument Sans","PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif;border:1px solid var(--line);border-radius:18px;background:transparent;color:var(--ink);cursor:pointer}.lang:hover{border-color:var(--ink)}
main>.lang{float:right;margin-left:16px}
:lang(zh-CN) body,:lang(zh-CN) button,:lang(zh-CN) select,:lang(zh-CN) svg text{font-family:"Instrument Sans","PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif}
:lang(zh-CN) :is(h1,h2,h3),:lang(zh-CN) .nums dd,:lang(zh-CN) .chi i,:lang(zh-CN) .chip text,:lang(zh-CN) .top a:first-child{font-family:"Instrument Serif","Noto Serif SC","Songti SC",SimSun,serif}
:lang(zh-CN) :is(h1,h2){line-height:1.18;letter-spacing:0}:lang(zh-CN) h3{line-height:1.35}:lang(zh-CN) p{line-height:1.75}:lang(zh-CN) em{font-style:normal;font-weight:600}
.lang-wait body{visibility:hidden}`;
  document.head.append(css);
  const font = () => { if (document.getElementById('zh-font')) return; const l = document.createElement('link'); l.id = 'zh-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400&display=swap'; document.head.append(l); };
  const button = document.createElement('button'); button.className = 'lang'; button.type = 'button';
  const show = () => {
    const zh = I18N.lang === 'zh'; root.lang = zh ? 'zh-CN' : 'en'; if (zh) font();
    button.textContent = zh ? 'English' : '中文'; button.lang = zh ? 'en' : 'zh-CN'; button.setAttribute('aria-label', zh ? 'Switch to English' : '切换到中文');
    document.querySelectorAll('img[data-zh]').forEach(i => { i.dataset.en ||= i.getAttribute('src'); i.src = zh ? i.dataset.zh : i.dataset.en; }); // pictures with words in them
    const t = document.querySelector('title'); if (t) visit(t); visit(document.body); see.takeRecords();
  };
  button.onclick = () => { I18N.lang = I18N.lang === 'zh' ? 'en' : 'zh'; remember(I18N.lang); show(); dispatchEvent(new Event('langchange')); };
  if (I18N.lang === 'zh') { root.classList.add('lang-wait'); setTimeout(() => root.classList.remove('lang-wait'), 3000); }
  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.top'); if (nav) nav.append(button); else document.querySelector('main').prepend(button);
    show(); root.classList.remove('lang-wait');
    for (const el of [document.body, document.querySelector('title')]) if (el) see.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTRS });
  });
}
