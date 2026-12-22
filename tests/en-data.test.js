// Kiểm tra dữ liệu Tiếng Anh lớp 3. Chạy: node tests/en-data.test.js
// Phần 1 — quy tắc chung cho mọi câu (và câu có nhãn mới book/track/ref).
// Phần 2 — quy tắc riêng từng lô, nhận diện bằng source.
// Giới hạn: kiểm "gợi ý không chứa nguyên văn đáp án" chỉ bắt trùng chữ; KHÔNG chứng minh được
// gợi ý không tiết lộ đáp án theo cách khác (diễn đạt lại, loại trừ…). Phần đó vẫn cần người rà.
const fs = require('fs'), path = require('path'), assert = require('assert');
const DIR = path.join(__dirname, '..', 'data-lop3', 'tieng-anh');
const TRACKS = new Set(['core', 'foundation', 'enrich']);
const BOOKS = new Set(['nik3', 'gs3', 'mshoa-explorer2', 'none']);
// Cơ sở nguồn: toc = theo mục lục; school-weekly = lịch/nội dung tuần của trường; page = đã đối chiếu trang sách thật.
// school-midterm = phạm vi đề thi giữa kỳ theo tài liệu trường (phiếu ôn GV, tờ tranh GV, Review); câu vẫn tự biên soạn.
// school-sheet = phạm vi theo phiếu bài tập trường phát (ảnh Nam gửi); câu tự biên soạn, tránh câu của phiếu.
const BASES = new Set(['toc', 'school-weekly', 'page', 'school-midterm', 'school-sheet', 'lesson-sheet', 'pilot']);   // pilot = nội dung thử dạng bài mới, chỉ mở với ?pilot=1

// lesson-sheet = phiếu trung tâm theo Unit/Lesson đã đối chiếu, không phải phiếu trường hay trang sách.
// Sổ dạng bài (js/qtypes) — kiểm schema theo type, không nới lỏng chung cho mọi câu.
const vm = require('vm');
const QCTX = { console }; QCTX.globalThis = QCTX; vm.createContext(QCTX);
for (const f of ['registry', 'listen-pick', 'order', 'spell-fix']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'qtypes', f + '.js'), 'utf8'), QCTX);
const QT = QCTX.QTypes;
// Mọi câu tiếng Anh theo id (để đối chiếu hình nguồn của lô thử dạng mới)
const ALLQ = {};
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.json') && x !== 'index.json'))
  JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).topic.questions.forEach(q => { ALLQ[q.id] = q; });

// Quy tắc riêng từng lô (thêm lô mới vào đây).
const LO2_WORDS = ['campsite', 'blanket', 'sleeping bag', 'camping stove', 'flashlight', 'compass', 'set up a tent', 'make a fire', 'clean up', 'get lost'];
// Bộ lựa chọn Codex đã chốt cho 3 câu cụm động từ Ms Hoa (đáp án đứng đầu).
const MSHOA_LOCKED = {
  'en_mshoa-e2-u6_q003': ['eat', 'read', 'write', 'play'],
  'en_mshoa-e2-u6_q004': ['take', 'eat', 'read', 'play'],
  'en_mshoa-e2-u6_q005': ['do', 'eat', 'drink', 'sleep'],
};
// Lô 3 — ôn giữa kỳ I: từ ngoài phạm vi cô không được hiện trong chữ bé thấy (đề + lựa chọn).
const LO3_OFFSCOPE = /\b(pharaohs?|tombs?|claws?|gold|treasure|archeologists?|exhibits?|thie(f|ves)|dig|mask|pyramid|has to|have to|steps)\b/i;
// Lô 4 — Past Simple thêm -ed: câu của phiếu trường (22/10, 23/10) không được chép sang kho.
const LO4_SHEET_SENTENCES = [/football yesterday/i, /dishes last night/i, /walk(ed)? to school in the morning/i, /movie last Sunday/i,
  /grandparents last weekend/i, /dinner for the whole family/i, /for the test\b/i, /clean(ed)? my room/i, /class at 8/i, /party last night/i,
  /basketball after school/i, /lost her toy/i, /red light/i, /at his mother/i, /museum last weekend/i, /mom with dinner/i, /computer games/i];
// Lô 6 — động từ bất quy tắc theo danh sách 30 từ của cô (6 nhóm × 5, theo thứ tự trên phiếu).
const IRR_ORDER = ['be', 'begin', 'break', 'bring', 'build', 'buy', 'catch', 'choose', 'come', 'cost', 'cut', 'do', 'draw', 'drive', 'eat',
  'fall', 'feel', 'find', 'get', 'give', 'go', 'grow', 'have', 'hear', 'hit', 'hold', 'keep', 'know', 'lead', 'leave',
  // 31–60: mặt sau phiếu cô (ảnh 60.jpg, 03/11)
  'let', 'lie', 'lose', 'make', 'meet', 'pay', 'put', 'read', 'ride', 'rise', 'run', 'say', 'see', 'sell', 'send',
  'set', 'sit', 'sleep', 'speak', 'spend', 'stand', 'take', 'teach', 'tell', 'think', 'throw', 'understand', 'wear', 'win', 'write'];
const IRR_PAST = { be: ['was', 'were'], begin: ['began'], break: ['broke'], bring: ['brought'], build: ['built'], buy: ['bought'], catch: ['caught'],
  choose: ['chose'], come: ['came'], cost: ['cost'], cut: ['cut'], do: ['did'], draw: ['drew'], drive: ['drove'], eat: ['ate'],
  fall: ['fell'], feel: ['felt'], find: ['found'], get: ['got'], give: ['gave'], go: ['went'], grow: ['grew'], have: ['had'], hear: ['heard'], hit: ['hit'],
  hold: ['held'], keep: ['kept'], know: ['knew'], lead: ['led'], leave: ['left'],
  let: ['let'], lie: ['lay'], lose: ['lost'], make: ['made'], meet: ['met'], pay: ['paid'], put: ['put'], read: ['read'], ride: ['rode'], rise: ['rose'],
  run: ['ran'], say: ['said'], see: ['saw'], sell: ['sold'], send: ['sent'],
  set: ['set'], sit: ['sat'], sleep: ['slept'], speak: ['spoke'], spend: ['spent'], stand: ['stood'], take: ['took'], teach: ['taught'], tell: ['told'], think: ['thought'],
  throw: ['threw'], understand: ['understood'], wear: ['wore'], win: ['won'], write: ['wrote'] };
// V3 khác V2 — lô này chỉ luyện gốc – quá khứ (built, brought, held, kept… trùng V2 nên không chặn)
const IRR_V3 = /\b(begun|broken|chosen|done|drawn|driven|eaten|fallen|given|gone|grown|known|gotten|lain|ridden|risen|seen|spoken|taken|thrown|worn|written)\b/;
// Lô 4–6 (Past Simple): đề hoàn toàn tiếng Anh để nút 🔊 đọc giọng Anh; chú nghĩa Việt nằm ở q.gloss (hiện riêng, không đọc).
// Audit giọng đọc 02/11: đề trộn Việt–Anh làm bộ đọc chọn giọng Việt cho cả câu và cả đáp án một từ.
const VI_CHARS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
// Articles are whole words: "an" inside Vietnamese "thời gian" does not reveal the answer.
function hintExposesAnswer(hint, answer) {
  if (/^(a|an)$/.test(answer)) return new RegExp('(^|[^\\p{L}])' + answer + '($|[^\\p{L}])', 'iu').test(hint);
  return hint.includes(answer);
}
assert.strictEqual(hintExposesAnswer('Từ chỉ thời gian này mở đầu bằng âm gì?', 'an'), false);
assert.strictEqual(hintExposesAnswer('Điền an vào chỗ trống.', 'an'), true);
assert.strictEqual(hintExposesAnswer('Hãy dùng a.', 'a'), true);
function enOnlyQ(q, err, tag) {
  if (VI_CHARS.test(q.q) || q.choices.some(c => VI_CHARS.test(c))) err(tag + ': đề/lựa chọn phải hoàn toàn tiếng Anh (chú nghĩa Việt để ở gloss)');
  // gloss hiện ngay dưới đề: không được chứa đáp án (trừ khi đáp án trùng động từ gốc đang chú nghĩa, vd let, put)
  const ans = String(q.choices[q.a] || '').split(' / ')[0];
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (q.gloss && ans && !(q.verbs || []).includes(ans) && new RegExp('(^|[^A-Za-z])' + esc(ans) + '($|[^A-Za-z])').test(q.gloss)) err(tag + ': gloss lộ đáp án');
  if ('gloss' in q && (typeof q.gloss !== 'string' || !q.gloss.trim() || !VI_CHARS.test(q.gloss))) err(tag + ': gloss là chú nghĩa tiếng Việt, không rỗng');
}
const LO7_WORDS = ['waterfall', 'coast', 'go kayaking', 'go zip-lining', 'go rock climbing', 'meet new people', 'light', 'heavy', 'safe', 'unsafe', 'dangerous', 'beautiful'];
const IRR_GROUP = v => Math.floor(IRR_ORDER.indexOf(v) / 5) + 1;
// Một lô bất quy tắc = 3 nhóm liên tiếp; đề thử của thẻ ôn rút đều 2 câu/nhóm khi đủ 6 nhóm (Codex chốt 02/11).
function irrRule(tag, groups, review) {
  return { count: 21, passages: [], check(q, err) {
    const r = q.ref;
    if (r.basis !== 'school-sheet' || !Array.isArray(r.sources) || !r.sources.length || !/tự biên soạn/.test(r.note)) err(tag + ': school-sheet + sources + note tự biên soạn');
    if (r.contentReview !== review) err(tag + ' cần contentReview ' + review);
    if (q.unit !== 'nik3-unit3' || q.book !== 'nik3' || q.track !== 'core' || q.stage !== 2) err(tag + ': nik3-unit3, nik3, core, stage 2');
    if (q.skill !== 'past-irregular') err(tag + ': skill past-irregular');
    if (!groups.includes(q.irrGroup) || !Array.isArray(q.verbs) || !q.verbs.length) err(tag + ': irrGroup ' + groups.join('–') + ' + verbs');
    else for (const v of q.verbs) if (!IRR_ORDER.includes(v) || IRR_GROUP(v) > q.irrGroup) err(tag + ': từ ' + v + ' ngoài danh sách / thuộc nhóm sau');
    if (IRR_V3.test(q.choices.join(' '))) err(tag + ': không dùng V3 làm nhiễu');
    if (/(^|[\s(;—-])[ABCD][:.)]\s/.test(q.explain)) err(tag + ': giải thích không dùng nhãn A–D (web xáo lựa chọn)');
    if (/mistake|builded|buyed|gived/.test(q.q) && (!/^Find the mistake\./.test(q.q) || !/^✅ Câu đúng: /.test(q.explain))) err(tag + ': câu sửa lỗi cần "Find the mistake." + "✅ Câu đúng:"');
    if (/" → /.test(q.q) && !/^Make the sentence (negative|positive)\. Keep it in the past/.test(q.q)) err(tag + ': câu đổi phải ghi rõ hướng đổi và giữ thì quá khứ');
    enOnlyQ(q, err, tag);
  }, after(qs, errs) {
    // Mỗi dạng quá khứ của các từ trong lô phải là đáp án đúng ở ≥ 1 câu riêng (1 động từ) thuộc nhóm mình
    for (const [v, forms] of Object.entries(IRR_PAST)) if (groups.includes(IRR_GROUP(v))) for (const f of forms) {
      if (!qs.some(q => q.irrGroup === IRR_GROUP(v) && q.verbs.length === 1 && q.verbs[0] === v && new RegExp('\\b' + f + '\\b').test(q.choices[q.a]))) errs.push(tag + ': chưa kiểm dạng quá khứ ' + v + ' → ' + f);
    }
    // Mỗi nhóm có ít nhất 1 câu didn't + dạng gốc là đáp án
    for (const g of groups) if (!qs.some(q => q.irrGroup === g && /didn't/.test(q.q + ' ' + q.choices[q.a]))) errs.push(tag + ': nhóm ' + g + ' thiếu câu didn\'t');
    const set = (IDX.reviewSets || []).find(x => x.id === 'en-batquytac-2026');
    if (!set || set.scope !== 'stage') return errs.push(tag + ': reviewSet en-batquytac-2026 cần scope stage');
    if (set.mockSize !== 2 * set.groups.length) errs.push(tag + ': đề thử phải 2 câu/nhóm (mockSize ' + set.mockSize + ', ' + set.groups.length + ' nhóm)');
    for (const g of groups) {
      const gr = set.groups[g - 1];
      const want = qs.filter(q => q.irrGroup === g).map(q => q.id).sort();
      if (!gr || JSON.stringify([...gr.required].sort()) !== JSON.stringify(want)) errs.push(tag + ': nhóm ' + g + ' lệch danh sách câu');
    }
  } };
}
const BATCH_RULES = {
  'claude-nik3-lo6-irregular-20261028': irrRule('lô 6a', [1, 2, 3], 'codex-noi-dung-20261028'),
  'claude-nik3-lo6b-irregular-20261102': irrRule('lô 6b', [4, 5, 6], 'codex-noi-dung-20261102'),
  'claude-nik3-lo6c-irregular-20261103': irrRule('lô 6c', [7, 8, 9], 'codex-noi-dung-20261103'),
  'claude-nik3-lo6d-irregular-20261103': irrRule('lô 6d', [10, 11, 12], 'codex-noi-dung-20261103b'),
  // Lô 7 — U3 Vocabulary 2 (phiếu trường U3-WS8): đề tiếng Anh; chỉ câu hỏi nghĩa ('… means:') có đáp án tiếng Việt.
  'claude-nik3-lo7-u3v2-20261103': { count: 24, passages: [], check(q, err) {
    const r = q.ref;
    if (r.basis !== 'school-sheet' || !Array.isArray(r.sources) || !r.sources.length || !/tự biên soạn/.test(r.note)) err('lô 7: school-sheet + sources + note tự biên soạn');
    if (r.contentReview !== 'codex-noi-dung-20261103b') err('lô 7 cần contentReview codex-noi-dung-20261103b');
    if (q.unit !== 'nik3-unit3' || q.book !== 'nik3' || q.track !== 'core' || q.stage !== 2) err('lô 7: nik3-unit3, nik3, core, stage 2');
    if (!Array.isArray(r.schoolWords) || !r.schoolWords.length || r.schoolWords.some(w => !LO7_WORDS.includes(w))) err('lô 7: schoolWords phải thuộc 12 từ phiếu');
    if (VI_CHARS.test(q.q)) err('lô 7: đề phải tiếng Anh (chú nghĩa ở gloss)');
    if (q.choices.some(c => VI_CHARS.test(c)) && !/ means:$/.test(q.q)) err('lô 7: chỉ câu hỏi nghĩa mới có đáp án tiếng Việt');
    const ans = q.choices[q.a];
    if (q.gloss && new RegExp('(^|[^A-Za-z])' + ans.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-z])').test(q.gloss)) err('lô 7: gloss lộ đáp án');
    if (q.image) err('lô 7 không có hình');
  }, after(qs, errs) {
    for (const w of LO7_WORDS) if (!qs.some(q => q.choices[q.a] === w || (q.ref.schoolWords || []).includes(w) && / means:$/.test(q.q))) errs.push('lô 7: chưa có câu mà đáp án là ' + w);
    const pos = [0, 0, 0, 0]; qs.forEach(q => pos[q.a]++);
    if (pos.some(n => n !== 6)) errs.push('lô 7: đáp án cần 6/6/6/6, có ' + pos.join('/'));
  } },
  'claude-nik3-lo5-didnt-20261028': { count: 20, passages: [], check(q, err) {
    const r = q.ref;
    if (r.basis !== 'school-sheet' || !Array.isArray(r.sources) || !r.sources.length || !/tự biên soạn/.test(r.note)) err('lô 5: school-sheet + sources + note tự biên soạn');
    if (r.contentReview !== 'codex-noi-dung-20261028') err('lô 5 cần contentReview codex-noi-dung-20261028');
    if (q.unit !== 'nik3-unit3' || q.book !== 'nik3' || q.track !== 'core' || q.stage !== 2) err('lô 5: nik3-unit3, nik3, core, stage 2');
    if (!['past-negative', 'past-ed'].includes(q.skill)) err('lô 5: skill past-negative / past-ed');
    if (q.image) err('lô 5 không có hình');
    if (LO4_SHEET_SENTENCES.some(re => re.test(q.q))) err('lô 5: trùng câu phiếu trường');
    // Câu có lỗi để sửa: phải báo rõ và giải thích mở đầu bằng câu đúng
    if (/smilied|didn't baked|Dad paint /.test(q.q) && (!/^Find the mistake\./.test(q.q) || !/^✅ Câu đúng: /.test(q.explain))) err('lô 5: câu sửa lỗi cần "Find the mistake." + "✅ Câu đúng:"');
    if (/" → /.test(q.q) && !/^Make the sentence (negative|positive)\. Keep it in the past/.test(q.q)) err('lô 5: câu đổi phải ghi rõ hướng đổi và giữ thì quá khứ');
    enOnlyQ(q, err, 'lô 5');
    if (/(this|tomorrow) morning/.test(q.q)) err('lô 5: mốc thời gian phải rõ quá khứ');
  }, after(qs, errs) {
    const pos = [0, 0, 0, 0]; qs.forEach(q => pos[q.a]++);
    if (pos.some(n => n !== 5)) errs.push('lô 5: đáp án cần 5/5/5/5, có ' + pos.join('/'));
  } },
  'claude-nik3-lo4-past-ed-20261022': { count: 30, passages: [], check(q, err) {
    const r = q.ref;
    if (r.basis !== 'school-sheet') err('lô 4 phải basis school-sheet');
    if (!Array.isArray(r.sources) || !r.sources.length || !/tự biên soạn/.test(r.note)) err('lô 4: cần sources + note tự biên soạn');
    if (r.contentReview !== 'codex-noi-dung-20261028') err('lô 4 cần contentReview codex-noi-dung-20261028');
    enOnlyQ(q, err, 'lô 4');
    if (q.unit !== 'nik3-unit3' || q.book !== 'nik3' || q.track !== 'core' || q.stage !== 2) err('lô 4: nik3-unit3, nik3, core, stage 2');
    if (!['past-ed', 'past-time'].includes(q.skill)) err('lô 4: skill past-ed / past-time');
    if (q.image) err('lô 4 không có hình');
    if (LO4_SHEET_SENTENCES.some(re => re.test(q.q))) err('lô 4: trùng câu phiếu trường');
    if (q.skill === 'past-ed' && q.q.includes('___') && !/\(\w+(: [^)]+)?\)/.test(q.q)) err('câu điền phải có động từ gốc trong ngoặc');
  }, after(qs, errs) {
    const pos = [0, 0, 0, 0]; qs.forEach(q => pos[q.a]++);
    if (Math.min(...pos) < 7) errs.push('lô 4: đáp án lệch vị trí ' + pos.join('/'));
  } },
  'claude-qtypes-pilot-20261012': { count: 10, passages: [], check(q, err) {
    if (!['listen-pick', 'order'].includes(q.type)) err('lô thử: chỉ listen-pick / order');
    if (q.ref.basis !== 'toc' || !/tự biên soạn/.test(q.ref.note)) err('lô thử: basis toc + ghi tự biên soạn');
    if (q.ref.contentReview) err('lô thử chưa được Codex duyệt chữ → không gắn contentReview');
    if (q.type === 'listen-pick') {
      const r = q.choiceImageReview || {};
      if (r.status !== 'ok' || !Array.isArray(r.from) || r.from.length !== q.choiceImages.length) err('choiceImageReview phải ok + from đủ từng ảnh');
      else q.choiceImages.forEach((img, i) => {
        const src = ALLQ[r.from[i]];
        if (!src || src.image !== img) err('ảnh ' + img + ' không khớp câu nguồn ' + r.from[i]);
        else if (!src.imageReview || src.imageReview.status !== 'ok') err('câu nguồn ' + r.from[i] + ' chưa duyệt hình');
        if (!fs.existsSync(path.join(__dirname, '..', img))) err('thiếu file ' + img);
      });
      if (q.choices.indexOf(q.audio.text) !== q.a) err('lời nghe phải trùng nhãn đáp án đúng');
      if (q.hint && q.hint.includes(q.audio.text)) err('gợi ý chứa lời nghe');
    }
    if (q.type === 'order' && q.hint && q.answers.some(a => q.hint.includes(a))) err('gợi ý chứa nguyên câu');
  }, after(qs, errs) {
    const n = t => qs.filter(q => q.type === t).length;
    if (n('listen-pick') !== 5 || n('order') !== 5) errs.push('lô thử: cần 5 listen-pick + 5 order');
    const pos = new Set(qs.filter(q => q.type === 'listen-pick').map(q => q.a));
    if (pos.size < 3) errs.push('lô thử: đáp án nghe dồn vị trí');
    if (!qs.some(q => q.type === 'order' && q.answers.length > 1)) errs.push('lô thử: cần ≥1 câu order nhiều thứ tự đúng');
    if (!qs.some(q => q.type === 'order' && new Set(q.tokens.map(t => t.text.toLowerCase())).size < q.tokens.length)) errs.push('lô thử: cần ≥1 câu order có từ lặp');
  } },
  'claude-nik3-lo3-giuaky-20261012': { count: 36, passages: [], check(q, err) {
    const r = q.ref;
    if (r.basis !== 'school-midterm') err('lô 3 phải basis school-midterm');
    if (!Array.isArray(r.sources) || !r.sources.length) err('lô 3 cần ref.sources');
    if (!/tự biên soạn/.test(r.note)) err('lô 3: note ghi câu/hình tự biên soạn');
    if (r.sources && r.sources.some(x => /Bài ôn|bộ Word/.test(x))) err('bộ Word tự soạn không phải nguồn phạm vi');
    if (!r.contentReview) err('lô 3 cần contentReview (Codex duyệt chữ)');
    if (q.image) {
      if (!q.imageReview || !['pending', 'ok'].includes(q.imageReview.status)) err('câu có hình cần imageReview pending/ok');
      if (q.imageReview && q.imageReview.status === 'ok' && (!q.imageReview.by || !q.imageReview.date || q.imageReview.checkedOn !== 'mobile-390')) err('imageReview ok cần by, date, checkedOn mobile-390');
    } else if (q.imageReview) err('imageReview chỉ cho câu có hình');
    if (LO3_OFFSCOPE.test(q.q + ' ' + q.choices.join(' '))) err('chữ ngoài phạm vi cô');
    if (q.unit === 'nik3-unit3' && q.stage !== 2) err('câu có từ U3 phải stage 2');
    if (q.unit === 'adj-adv' && (q.book !== 'none' || q.track !== 'foundation')) err('adj-adv: book none, track foundation');
    if (/^nik3-/.test(q.unit) && (q.book !== 'nik3' || q.track !== 'core')) err('NIK3: book nik3, track core');
    if (q.skill === 'adj-adv' && /\b(is|are|be)\s*(→|->|\+)/i.test(q.hint)) err('không dạy mẹo is/are/be → tính từ');
  }, after(qs, errs) {
    const pos = [0, 0, 0, 0]; qs.forEach(q => pos[q.a]++);
    if (Math.min(...pos) < 8) errs.push('lô 3: đáp án lệch vị trí ' + pos.join('/'));
    if (qs.filter(q => q.image).length !== 20) errs.push('lô 3: cần 20 câu có hình');
  } },
  'claude-mshoa-e2u6-l12-20261010': { count: 23, passages: ['en-mshoa-E'], check(q, err) {
    const bl = q.bookLesson || {};
    if (q.unit !== 'e2-u6' || q.book !== 'mshoa-explorer2') err('Ms Hoa phải unit e2-u6, book mshoa-explorer2');
    if (bl.book !== 'mshoa-explorer2' || bl.unit !== 6 || ![1, 2].includes(bl.lesson)) err('bookLesson hỏng (chỉ L1–L2)');
    if ('stage' in q) err('Ms Hoa không mang stage (không phụ thuộc thiết lập giai đoạn NIK)');
    if ('lesson' in q) err('không dùng trường lesson (dành cho mốc bài Toán)');
    if (q.ref.basis !== 'page' || !Number.isInteger(q.ref.page) || q.ref.page < 117 || q.ref.page > 128) err('ref.page phải là trang L1–L2 (117–128)');
    if (!/tự biên soạn/.test(q.ref.note) || !/tr\.\d/.test(q.ref.note)) err('note phải ghi tự biên soạn + trang');
    if (bl.lesson === 1 && q.ref.page > 122) err('câu L1 dẫn trang L2');
    if (q.passage && (bl.lesson !== 2 || !/tự biên soạn/.test(q.passageNote || ''))) err('đoạn E: lesson 2 + ghi tự biên soạn');
    if (q.passage && !/căn cứ L1/.test(q.ref.note) || q.passage && !/chỉ mở sau L2/.test(q.ref.note)) err('đoạn E: note tách căn cứ L1 và lý do mở sau L2');
    if (!q.passage && !new RegExp('Lesson ' + bl.lesson + '\\b').test(q.ref.note)) err('note phải ghi đúng Lesson của câu');
    // q003–q005: khoá bộ lựa chọn đã chốt (bỏ nhiễu get vì get breakfast / get my homework vẫn có nghĩa hợp lệ).
    // Không cấm get chung: get up, get dressed là cụm đúng của bài.
    const locked = MSHOA_LOCKED[q.id];
    if (locked && (q.choices[q.a] !== locked[0] || JSON.stringify([...q.choices].sort()) !== JSON.stringify([...locked].sort()))) err('bộ lựa chọn đã chốt bị đổi');
    if (/\bdoes\b/i.test(q.q)) err('đề không dùng does (ngôi 3 chưa học)');
    if (/\b(late|early)\b/i.test(q.q + ' ' + q.choices.join(' '))) err('late/early thuộc L3');
  }, after(qs, errs) {
    // Phạm vi theo bài: học đến L1 → chỉ câu L1, không có đoạn E; học đến L2 → đủ 23 câu.
    const upTo = n => qs.filter(q => q.bookLesson.lesson <= n);
    const l1 = upTo(1);
    if (l1.length !== 12 || l1.some(q => q.passage || q.ref.page > 122)) errs.push('Ms Hoa: phạm vi L1 lẫn câu L2/đoạn E');
    if (upTo(2).length !== 23) errs.push('Ms Hoa: phạm vi L2 phải đủ 23 câu');
    if (qs.filter(q => q.skill === 'spelling').length > 2) errs.push('Ms Hoa: tối đa 2 câu chính tả');
    const pos = [0, 0, 0, 0]; qs.forEach(q => pos[q.a]++);
    if (Math.min(...pos) < 5) errs.push('Ms Hoa: đáp án lệch vị trí ' + pos.join('/'));
  } },
  'claude-nik3-lo2-u3v1-20261009': { count: 23, passages: ['en-lo2-D'], check(q, err) {
    if (q.ref.basis !== 'school-weekly' || q.ref.scheduledPages !== '38–39') err('lô 2 phải school-weekly, scheduledPages 38–39');
    if (q.stage !== 2 || q.unit !== 'nik3-unit3') err('lô 2 phải stage 2, unit nik3-unit3');
    if (q.passage && !/tự biên soạn/.test(q.passageNote || '')) err('đoạn D phải ghi tự biên soạn');
    if (/please\s+(___\s+)?get lost/i.test(q.q + ' ' + q.choices.join(' '))) err('không dùng "Please get lost"');
    q.ref.schoolWords.forEach(w => { if (!LO2_WORDS.includes(w)) err('schoolWords lạ: ' + w); });
  }, after(qs, errs) {
    // Kiểm tra SƠ BỘ độ phủ 10 từ/cụm của trường, chỉ đếm chữ bé nhìn thấy (đề + lựa chọn), KHÔNG đếm metadata (ref.schoolWords).
    // "Trọng tâm" = từ nằm trong đề hoặc đáp án đúng, ≥ 2 câu; "xuất hiện" = đề hoặc bất kỳ lựa chọn, ≥ 2 câu.
    // Giới hạn: từ nằm trong đoạn đọc chưa chắc là kỹ năng câu hỏi đang kiểm — việc đó vẫn cần người rà.
    const has = (txt, w) => txt.toLowerCase().includes(w) || (w === 'set up a tent' && /setting up a tent/i.test(txt));
    for (const w of LO2_WORDS) {
      const focus = qs.filter(q => has(q.q + ' ' + q.choices[q.a], w)).length;
      const seen = qs.filter(q => has(q.q + ' ' + q.choices.join(' '), w)).length;
      if (focus < 2 || seen < 2) errs.push('lô 2: "' + w + '" trọng tâm ' + focus + ', xuất hiện ' + seen);
    }
  } },
  'claude-nik3-lo1-20261008': { count: 34, passages: ['en-lo1-A', 'en-lo1-B', 'en-lo1-C'], check(q, err) {
    if (q.ref.basis !== 'toc') err('lô 1 phải basis toc');
    if ('page' in q.ref || /tr\.\s?\d/.test(q.ref.note || '')) err('lô 1 không ghi trang');
    if (!/chưa xác nhận khớp/.test(q.ref.note || '')) err('lô 1 phải ghi mục lục chưa xác nhận khớp sách trường');
  } },
  // Pilot sửa chính tả (Codex duyệt 30/10): 13 spell-fix + 3 câu kiểm tra; chi tiết ở tests/pilot-spell-fix.test.js
  'claude-pilot-spell-fix-20261030': { count: 16, passages: [], check(q, err) {
    if (q.ref.basis !== 'pilot' || q.ref.contentReview !== 'codex-noi-dung-20261030') err('pilot: basis pilot + contentReview');
    if (!(q.type === 'spell-fix' || q.pilotCheck)) err('pilot: chỉ spell-fix hoặc câu kiểm tra');
  } },
};

// Lượt rà câu cũ (q.review): khớp báo cáo rà 101 câu (project claude/tieng-anh-ra-101-cau.md).
const IDX = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
const ROUNDS = IDX.reviewRounds || {};
const RA101 = { round: 'claude-ra-101-20261009', total: 101, ok: 71,
  fixed: ['en_nik3-unit1_q010', 'en_nik3-unit2_q008', 'en_nik3-unit2_q009', 'en_nik3-unit2_q018',
    'en_reading-nik3_q005', 'en_reading-nik3_q006', 'en_reading-nik3_q007', 'en_reading-nik3_q008', 'en_reading-nik3_q011',
    'en_adj-adv_q012', 'en_adj-adv_q013',
    // Codex chốt 3 câu chờ quyết định + q025 (lượt 2)
    'en_nik3-unit2_q003', 'en_adj-adv_q001', 'en_adj-adv_q014', 'en_adj-adv_q025',
    // Lượt 2: sửa gợi ý lộ nguyên văn đáp án (test bắt được)
    'en_adj-adv_q006', 'en_adj-adv_q007', 'en_adj-adv_q016', 'en_adj-adv_q018', 'en_adj-adv_q022',
    'en_nik3-unit1_q019', 'en_nik3-unit1_q021', 'en_nik3-unit1_q022', 'en_nik3-unit2_q015', 'en_nik3-unit2_q016', 'en_nik3-unit2_q017',
    'en_global-success-3_q004', 'en_global-success-3_q012', 'en_global-success-3_q013', 'en_global-success-3_q015'],
  pending: [] };
BATCH_RULES['codex-mshoa-e2u7-determiners-20261109'] = {
  count:21, passages:[], check(q,err) {
    if(q.book!=='mshoa-explorer2'||q.unit!=='e2-u7'||q.bookLesson?.unit!==7||q.bookLesson?.lesson!==2) err('U7 L2: nhãn phạm vi sai');
    if(q.ref.basis!=='lesson-sheet'||!q.ref.sources?.includes('TGR2 U7 L2 (1).docx — 3 trang Countable and uncountable nouns, Nam gửi 09/11/2026')) err('U7 L2: thiếu nguồn phiếu');
    if(VI_CHARS.test(q.q)||q.choices.some(c=>VI_CHARS.test(c))) err('U7 L2: đề và đáp án phải tiếng Anh');
    if(!['articles-a-an','some-any','determiners-mixed'].includes(q.skill)) err('U7 L2: skill sai');
  }, after(qs,errs) {
    const positions=[0,0,0,0];qs.forEach(q=>positions[q.a]++);
    if(JSON.stringify(positions.slice().sort())!==JSON.stringify([5,5,5,6])) errs.push('U7 L2: vị trí đáp án cần 6/5/5/5');
    for(let period=1;period<=4;period++) if(qs.every((q,i)=>q.a===qs[i%period].a)) errs.push('U7 L2: đáp án lặp chu kỳ '+period);
    const hour=qs.find(q=>q.id==='en_mshoa-e2-u7_q021');
    if(!hour||!hour.q.includes('___ hour')||hour.choices[hour.a]!=='an') errs.push('U7 L2: cần an hour kiểm âm đầu');
    if(qs.some(q=>/\/[seb]\//.test(q.explain))) errs.push('U7 L2: bỏ IPA khỏi giải thích');
    if(qs.find(q=>q.id==='en_mshoa-e2-u7_q006')?.hint!=='Từ nào đứng ngay sau chỗ trống? Nghe âm đầu của từ đó.') errs.push('U7 L2: hint empty cup phải nhắc từ ngay sau chỗ trống');
  }
};
// Lô ôn sau Progress test 1 (Ms Hoa): mỗi câu nối một bài Lý thuyết có thật; đề + lựa chọn tiếng Anh.
const THEORY = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'theory', 'lop3.json'), 'utf8'));
const THEORY_IDS = new Set(THEORY.lessons.filter(l => l.subject === 'tieng-anh').map(l => l.id));
const PT1_SKILL = { 'en-do-does': 'present-do-does', 'en-third-person-s': 'present-third-s', 'en-present-continuous': 'present-continuous',
  'en-pronoun-answer': 'pronoun-answer', 'en-time-oclock': 'time-oclock', 'en-spelling-book': 'spelling' };
// Câu trong đề Progress test 1 — không chép sang kho
const PT1_EXAM = [/farmer grows carrots/i, /builder builds houses\b(?!.*___)/i, /soccer player\. He/i, /helps Grandma/i, /taxi driver/i, /eat dinner\?$/i,
  /eat breakfast at school/i, /Lan go to bed at 10/i, /you and your friends go to school every day/i, /mom eat breakfast at 7/i];
BATCH_RULES['claude-mshoa-pt1-theory-20261119'] = {
  count: 37, passages: [], check(q, err) {
    if (q.book !== 'mshoa-explorer2' || q.unit !== 'e2-u6' || q.bookLesson?.unit !== 6 || q.bookLesson?.lesson !== 2) err('PT1: nhãn phạm vi sai');
    if (!THEORY_IDS.has(q.theoryId)) err('PT1: theoryId không có trong data/theory/lop3.json');
    else if (PT1_SKILL[q.theoryId] !== q.skill) err('PT1: skill không khớp bài lý thuyết');
    if (VI_CHARS.test(q.q) || q.choices.some(c => VI_CHARS.test(c))) err('PT1: đề và đáp án phải tiếng Anh');
    if (PT1_EXAM.some(re => re.test(q.q))) err('PT1: chép câu trong đề thi');
    if (q.ref.basis !== 'lesson-sheet' || !q.ref.sources?.[0]?.includes('Progress test 1')) err('PT1: thiếu nguồn');
  }, after(qs, errs) {
    const positions = [0, 0, 0, 0]; qs.forEach(q => positions[q.a]++);
    if (Math.max(...positions) - Math.min(...positions) > 1) errs.push('PT1: vị trí đáp án lệch ' + positions);
    for (let period = 1; period <= 4; period++) if (qs.every((q, i) => q.a === qs[i % period].a)) errs.push('PT1: đáp án lặp chu kỳ ' + period);
    for (const id of Object.keys(PT1_SKILL)) if (!qs.some(q => q.theoryId === id)) errs.push('PT1: bài ' + id + ' chưa có câu');
    const stems = new Set(); qs.forEach(q => { if (stems.has(q.q)) errs.push('PT1: trùng đề ' + q.q); stems.add(q.q); });
  }
};
const reviewed = [];
const errs = [], ids = new Set(), passages = {}, bySource = {};
let tagged = 0;
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.json') && x !== 'index.json')) {
  const t = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).topic;
  for (const q of t.questions) {
    const err = m => errs.push(q.id + ': ' + m);
    // ── Chung cho mọi câu
    if (ids.has(q.id)) err('trùng id'); ids.add(q.id);
    const qt = QT.typeOf(q);
    if (qt !== 'mcq') QT.validate(q).forEach(m => err('[' + qt + '] ' + m));
    if (qt !== 'order' && qt !== 'spell-fix') {
      if (!Array.isArray(q.choices) || q.choices.length !== 4 || new Set(q.choices).size !== 4) err('cần 4 lựa chọn khác nhau');
      if (!Number.isInteger(q.a) || q.a < 0 || q.a >= (q.choices || []).length) err('a hỏng');
    }
    if (q.imageReview !== undefined && !q.image) err('imageReview chỉ cho câu có hình');
    // Giọng đọc (review dc4c8ca): đề trộn Việt–Anh mà nút 🔊 đọc (trắc nghiệm, sắp xếp) phải khai báo q.speak — không để máy đoán ranh giới.
    // Các đoạn ghép lại đúng nguyên đề (không thêm/bớt chữ, không lộ đáp án); đoạn en không có dấu Việt, đoạn vi có ít nhất một chữ có dấu.
    if (VI_CHARS.test(q.q || '') && qt !== 'spell-fix' && qt !== 'listen-pick' && !Array.isArray(q.speak)) err('đề trộn Việt–Anh cần q.speak');
    if (q.speak !== undefined) {
      const sp = Array.isArray(q.speak) ? q.speak : [];
      const norm = x => String(x || '').replace(/\s+/g, ' ').trim();
      if (!sp.length || sp.some(p => !p || !['vi', 'en'].includes(p.lang) || !norm(p.text))) err('q.speak hỏng');
      else {
        if (norm(sp.map(p => p.text).join(' ')) !== norm(q.q)) err('q.speak ghép lại phải đúng nguyên đề');
        if (sp.some(p => p.lang === 'en' && VI_CHARS.test(p.text))) err('q.speak: đoạn en có dấu Việt');
        if (sp.some(p => p.lang === 'vi' && !VI_CHARS.test(p.text))) err('q.speak: đoạn vi không có chữ Việt có dấu');
      }
    }
    if (q.review !== undefined) {
      reviewed.push(q);
      if (!ROUNDS[q.review.round] || !['ok', 'fixed', 'pending', 'rejected'].includes(q.review.status)) err('review lạ');
      // Câu lô (có ref) chỉ mang review khi bị đánh dấu lỗi sau duyệt (pending / rejected) để chặn khỏi Ôn tổng hợp
      if (q.ref && !['pending', 'rejected'].includes(q.review.status)) err('câu lô chỉ dùng review để chặn (pending/rejected)');
    }
    if (q.track === undefined && q.book === undefined && q.ref === undefined) continue;
    // ── Chung cho câu có nhãn mới
    tagged++;
    if (!TRACKS.has(q.track)) err('track lạ ' + q.track);
    if (!BOOKS.has(q.book)) err('book lạ ' + q.book);
    const r = q.ref;
    if (!r || !BASES.has(r.basis) || !r.note || !Array.isArray(r.toc) || !Array.isArray(r.extraWords) || !r.by || !r.date) err('ref thiếu trường / basis lạ');
    if (r && r.basis === 'page' && !Number.isInteger(r.page) && !/tr\.\s?\d/.test(r.note || '')) err('basis page phải có số trang');
    if (r && r.basis === 'school-weekly') {
      if (!r.scheduledPages || !Array.isArray(r.schoolWords) || !r.schoolWords.length) err('school-weekly cần scheduledPages + schoolWords');
      if ('page' in r) err('school-weekly không ghi page (trang chỉ là trang lịch trường chỉ định)');
    }
    if (r && /approvedBy/.test(JSON.stringify(r))) err('không dùng approvedBy');
    if ((!q.hint && !q.noHint) || !q.explain) err('thiếu hint/explain');
    if (q.noHint && (q.hint || !q.pilotCheck)) err('noHint chỉ cho câu kiểm tra pilot, không kèm hint');
    if (q.hint && q.choices && q.choices[q.a] && hintExposesAnswer(q.hint, q.choices[q.a])) err('gợi ý chứa nguyên văn đáp án');
    if (q.passage) {
      const m = /^Read: "(.+?)" /.exec(q.q);
      if (!m) err('câu đọc phải chứa đoạn trong q');
      else if (passages[q.passage] !== undefined && passages[q.passage] !== m[1]) err('đoạn ' + q.passage + ' lệch chữ');
      else passages[q.passage] = m[1];
    }
    // ── Riêng từng lô
    (bySource[q.source] = bySource[q.source] || []).push(q);
    const rule = BATCH_RULES[q.source];
    if (rule && r) rule.check(q, err);
  }
}
for (const [src, rule] of Object.entries(BATCH_RULES)) {
  const qs = bySource[src] || [];
  if (qs.length !== rule.count) errs.push(src + ': cần ' + rule.count + ' câu, có ' + qs.length);
  const ps = [...new Set(qs.map(q => q.passage).filter(Boolean))].sort();
  if (JSON.stringify(ps) !== JSON.stringify(rule.passages)) errs.push(src + ': đoạn đọc ' + ps.join(','));
  if (rule.after) rule.after(qs, errs);
}
// Lượt rà 101 câu: đúng số câu, đúng danh sách đã sửa / chờ quyết định
{
  const r = reviewed.filter(q => q.review.round === RA101.round && !q.ref);
  const ids = st => r.filter(q => q.review.status === st).map(q => q.id).sort();
  if (r.length !== RA101.total) errs.push('rà 101: có ' + r.length + ' câu');
  if (ids('ok').length !== RA101.ok) errs.push('rà 101: ok ' + ids('ok').length);
  if (JSON.stringify(ids('fixed')) !== JSON.stringify([...RA101.fixed].sort())) errs.push('rà 101: danh sách fixed lệch');
  if (JSON.stringify(ids('pending')) !== JSON.stringify([...RA101.pending].sort())) errs.push('rà 101: danh sách pending lệch');
  if (r.some(q => q.source === 'claude-audit-20260924')) errs.push('rà 101 không gồm 104 câu claude-audit');
  const byId = Object.fromEntries(r.map(q => [q.id, q]));
  for (const id of ['en_adj-adv_q001', 'en_adj-adv_q014']) if (byId[id].choices.includes('quick') || byId[id].choices[byId[id].a] !== 'quickly') errs.push(id + ': bỏ nhiễu quick, đáp án quickly');
  if (r.some(q => q.hint && q.hint.includes(q.choices[q.a]))) errs.push('rà 101: gợi ý chứa nguyên văn đáp án ' + r.filter(q => q.hint && q.hint.includes(q.choices[q.a])).map(q => q.id));
}
// Đợt ôn theo danh sách (index.json reviewSets): ID có thật, không trùng, required/extra tách rời, chữ bé thấy trong phạm vi
{
  const all = {};
  for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.json') && x !== 'index.json'))
    JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).topic.questions.forEach(q => { all[q.id] = q; });
  for (const set of IDX.reviewSets || []) {
    const seen = new Set();
    if (!set.imageGate || set.imageGate.field !== 'imageReview.status' || set.imageGate.mustEqual !== 'ok') errs.push(set.id + ': thiếu imageGate');
    for (const g of set.groups) for (const [kind, list] of [['required', g.required], ['extra', g.extra]]) for (const id of list) {
      if (!all[id]) errs.push(set.id + ': ID không có ' + id);
      else if (LO3_OFFSCOPE.test(all[id].q + ' ' + all[id].choices.join(' '))) errs.push(set.id + ': ' + id + ' có chữ ngoài phạm vi');
      if (seen.has(id)) errs.push(set.id + ': trùng ID ' + id); seen.add(id);
    }
  }
  const gk = (IDX.reviewSets || []).find(x => x.id === 'en-giuaky1-2026');
  if (!gk) errs.push('thiếu đợt en-giuaky1-2026');
  else {
    const where = id => gk.groups.some(g => g.required.includes(id)) ? 'required' : gk.groups.some(g => g.extra.includes(id)) ? 'extra' : null;
    // Nam chốt: cho thú ăn, mời ngồi, the animals → extra; diplodocus (U2 q031) → extra
    for (const id of ['en_nik3-unit1_q054', 'en_nik3-unit1_q059', 'en_nik3-unit1_q061', 'en_nik3-unit2_q031']) if (where(id) !== 'extra') errs.push('giữa kỳ: ' + id + ' phải ở extra');
    for (const id of ['en_nik3-unit2_q001', 'en_nik3-unit2_q002', 'en_nik3-unit2_q004', 'en_nik3-unit2_q005']) if (where(id) !== 'required') errs.push('giữa kỳ: ' + id + ' phải ở required (đã sửa nhiễu)');
  }
}
assert.deepStrictEqual(errs, []);
console.log('en-data OK —', tagged, 'câu có nhãn mới,', Object.keys(passages).length, 'đoạn đọc,', Object.keys(BATCH_RULES).length, 'lô có quy tắc riêng');
