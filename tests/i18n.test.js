// Run with: node --test
const test = require('node:test'), assert = require('node:assert'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const I18N = require('../i18n/i18n.js'); for (const f of ['common', 'course']) require(`../i18n/zh-${f}.js`);
const box = vm.createContext({ console }); for (const f of ['physics', 'lessons', 'studio', 'lab', 'layout']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../course', f + '.js'), 'utf8'), box);
const { LESSONS, LAB_QUIZ, KNOBS, LAYOUT_QUIZ } = vm.runInContext('({ LESSONS, LAB_QUIZ, KNOBS, LAYOUT_QUIZ })', box);
const sub = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/([EI])_([JCc])/g, '$1<sub>$2</sub>'); // as in course/app.js
const words = s => /[A-Za-z]{4}/.test(s.replace(/<[^>]*>/g, '')); // answers that are only a formula need no translation

test('every class is translated: titles, ideas, controls, tasks and questions', () => {
  const need = LESSONS.flatMap(l => [l.part, l.title, l.goal, ...l.idea, l.note, l.explain, l.task, ...l.controls.map(c => c[1]), ...l.quiz.flatMap(q => [sub(q[0]), sub(q[3])])])
    .concat([LAB_QUIZ, LAYOUT_QUIZ].flatMap(q => Object.values(q).flat()).flatMap(q => [q[0], ...q[1], sub(q[3])]), KNOBS.map(k => k[1]));
  assert.deepEqual(need.filter(s => words(s) && I18N.find(s) === null), []);
});
test('patterns keep the numbers in place', () => {
  assert.equal(I18N.find('Next: The transmon'), '下一课：Transmon 量子比特');
  assert.equal(I18N.find('7 of 9 targets pass'), '7 / 9 项指标通过');
  assert.equal(I18N.find('a sentence nobody has translated'), null);
});
test('only comments change in code', () => assert.equal(I18N.code('x = 1  # GHz\ntotal = a + b  # first path'), 'x = 1  # GHz\ntotal = a + b  # 第一条路径'));
