// Lô "Ôn thi cuối học kì 1" Toán (22/12/2026): số câu, đáp án, gợi ý, nối lý thuyết, chủ đề đầu danh sách.
// Run: node tests/toan-onthi-hk1.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const dir = path.join(__dirname, '..', 'data-lop3', 'toan');
const idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
const qs = JSON.parse(fs.readFileSync(path.join(dir, 'on-thi-cuoi-hk1.json'), 'utf8')).topic.questions;
const theory = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'theory', 'lop3.json'), 'utf8'));
const lessonIds = new Set(theory.lessons.map(l => l.id));
const t = idx.topics[0];
assert.strictEqual(t.file, 'on-thi-cuoi-hk1.json', 'chủ đề ôn thi phải đứng đầu');
assert.strictEqual(t.count, qs.length);
assert.strictEqual(qs.length, 54);
assert.strictEqual(new Set(qs.map(q => q.id)).size, qs.length, 'trùng id');
const pos = [0, 0, 0, 0];
for (const q of qs) {
  const m = q.id;
  assert.ok(/^toan_on-thi-cuoi-hk1_q\d{3}$/.test(q.id), m);
  assert.strictEqual(q.choices.length, 4, m);
  assert.strictEqual(new Set(q.choices).size, 4, m + ': lựa chọn trùng');
  assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < 4, m);
  assert.ok(q.hint && q.explain, m + ': thiếu gợi ý/giải thích');
  assert.ok(!q.hint.includes(q.choices[q.a]) || /^\d$/.test(q.choices[q.a]), m + ': gợi ý lộ đáp án');
  assert.ok(!('stage' in q), m + ': lô ôn thi không gắn giai đoạn để luôn hiện');
  if (q.theoryId) assert.ok(lessonIds.has(q.theoryId), m + ': theoryId không có bài');
  pos[q.a]++;
}
assert.ok(Math.max(...pos) - Math.min(...pos) <= 2, 'đáp án lệch vị trí: ' + pos);
const g = theory.subjects.find(s => s.id === 'toan').groups[0];
assert.strictEqual(g.name, 'Ôn thi cuối học kì 1');
g.lessons.forEach(id => assert.ok(lessonIds.has(id), 'thiếu bài ' + id));
console.log('toan-onthi-hk1 OK — 54 câu, đáp án ' + pos.join('/') + ', 6 bài lý thuyết');
