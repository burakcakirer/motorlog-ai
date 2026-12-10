// V2 record store: localStorage persistence, V1/V2 matrix, export/import.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './load-engine.js';

const M = loadEngine();
// vm-context objects have a foreign prototype; compare as plain JSON.
const J = x => JSON.parse(JSON.stringify(x));
const deq = (a, b, m) => assert.deepEqual(J(a), J(b), m);

function fakeStorage() {
  const data = new Map();
  return {
    data,
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k)
  };
}
const throwing = {
  getItem() { throw new Error('denied'); },
  setItem() { throw new Error('denied'); },
  removeItem() { throw new Error('denied'); }
};

const base = (o = {}) => ({ testId: 'T1', version: 'V1', verdict: 'fail', note: 'n', expectedText: 'Temperature / Cooling',
  output: 'out', ac: { AC1: 'pass', AC6: 'fail' }, reviewer: 'Nuri', comment: 'c',
  createdAt: '2026-12-10T09:00:00.000Z', ...o });

test('upsert, list and persistence across store instances', () => {
  const st = fakeStorage();
  const s = M.createRecordStore(st);
  const r = s.upsert(base());
  assert.ok(r.id);
  assert.equal(r.ac.AC2, 'na');
  assert.equal(s.list().length, 1);
  assert.ok(st.data.get(M.RECORD_STORAGE_KEY).includes('"T1"'));
  const s2 = M.createRecordStore(st);
  assert.equal(s2.list().length, 1);
  assert.equal(s2.list()[0].reviewer, 'Nuri');
  s2.upsert({ ...s2.list()[0], comment: 'edited' });
  assert.equal(s2.list().length, 1, 'same id updates');
  assert.equal(s2.list()[0].comment, 'edited');
  assert.equal(s.isPersistent(), true);
});

test('upsert rejects invalid testId, version or verdict and truncates output', () => {
  const s = M.createRecordStore(fakeStorage());
  assert.throws(() => s.upsert(base({ testId: 'T9' })));
  assert.throws(() => s.upsert(base({ version: 'V3' })));
  assert.throws(() => s.upsert(base({ verdict: 'ok' })));
  assert.throws(() => s.upsert(null));
  const r = s.upsert(base({ output: 'x'.repeat(9000), ac: { AC1: 'maybe' } }));
  assert.equal(r.output.length, 8000);
  assert.equal(r.ac.AC1, 'na');
});

test('matrix: V1 and V2 latest per test, changed flag, custom row', () => {
  const s = M.createRecordStore(fakeStorage());
  s.upsert(base({ verdict: 'fail', createdAt: '2026-12-10T10:00:00.000Z' }));
  s.upsert(base({ verdict: 'partial', createdAt: '2026-12-10T11:00:00.000Z' }));
  s.upsert(base({ version: 'V2', verdict: 'pass', createdAt: '2026-12-10T12:00:00.000Z' }));
  s.upsert(base({ testId: 'T2', verdict: 'pass' }));
  s.upsert(base({ testId: 'T2', version: 'V2', verdict: 'pass' }));
  let m = s.matrix();
  deq(m.map(r => r.testId), ['T1', 'T2', 'T3', 'T4', 'T5']);
  assert.equal(m[0].V1.verdict, 'partial', 'latest V1');
  assert.equal(m[0].V2.verdict, 'pass');
  assert.equal(m[0].changed, true);
  assert.equal(m[1].changed, false);
  assert.equal(m[2].V1, null);
  assert.equal(m[2].changed, false);
  s.upsert(base({ testId: 'custom' }));
  m = s.matrix();
  assert.equal(m[5].testId, 'custom');
});

test('remove and clear', () => {
  const st = fakeStorage();
  const s = M.createRecordStore(st);
  const a = s.upsert(base());
  s.upsert(base({ testId: 'T2' }));
  assert.equal(s.remove(a.id), true);
  assert.equal(s.remove('nope'), false);
  assert.equal(s.list().length, 1);
  s.clear();
  assert.equal(s.list().length, 0);
  assert.equal(M.createRecordStore(st).list().length, 0);
});

test('CSV escaping and formula-injection guard', () => {
  const s = M.createRecordStore(fakeStorage());
  s.upsert(base({ comment: 'He said "loud", then\nstopped', reviewer: '=HYPERLINK("x")', output: '+cmd', note: '-1, @sum' }));
  const csv = s.toCSV().replace(/^\uFEFF/, '');
  const [header, row] = [csv.split('\r\n')[0], csv.split('\r\n').slice(1).join('\r\n')];
  assert.ok(header.startsWith('id,testId,version,verdict,AC1'));
  assert.ok(row.includes('"He said ""loud"", then\nstopped"'));
  assert.ok(row.includes(`"'=HYPERLINK(""x"")"`));
  assert.ok(row.includes(",'+cmd"));
  assert.ok(row.includes(`"'-1, @sum"`));
});

test('JSON export/import round trip and invalid input', () => {
  const s = M.createRecordStore(fakeStorage());
  s.upsert(base());
  s.upsert(base({ testId: 'T3', version: 'V2', verdict: 'pass' }));
  const json = s.toJSON();
  const t = M.createRecordStore(fakeStorage());
  deq(t.importJSON(json), { added: 2, skipped: 0 });
  assert.equal(t.list().length, 2);
  deq(t.importJSON(json), { added: 0, skipped: 2 }, 'existing ids are deduped (skipped)');
  assert.equal(t.list().length, 2);
  const noId = { ...base(), id: undefined };
  deq(t.importJSON(JSON.stringify([noId, noId])), { added: 2, skipped: 0 }, 'missing ids get new ids');
  assert.equal(new Set(t.list().map(r => r.id)).size, 4);
  deq(t.importJSON('[{"testId":"T1"},{"foo":1},' + JSON.stringify(base({ id: 'x1' })) + ']'), { added: 1, skipped: 2 });
  assert.equal(t.importJSON('not json').error, 'invalid-json');
  assert.equal(t.importJSON('{"a":1}').error, 'invalid-shape');
});

test('throwing storage falls back to memory', () => {
  const s = M.createRecordStore(throwing);
  assert.equal(s.isPersistent(), false);
  const r = s.upsert(base());
  assert.equal(s.list().length, 1);
  assert.equal(s.list()[0].id, r.id);
});

test('corrupt stored data starts empty without losing persistence', () => {
  const st = fakeStorage();
  st.setItem(M.RECORD_STORAGE_KEY, '{broken');
  const s = M.createRecordStore(st);
  assert.equal(s.list().length, 0);
  assert.equal(s.isPersistent(), true);
  s.upsert(base());
  assert.equal(M.createRecordStore(st).list().length, 1);
});

test('D3: CSV starts with a UTF-8 BOM and keeps Turkish characters; importJSON unaffected', () => {
  const s = M.createRecordStore(fakeStorage());
  s.upsert(base({ reviewer: 'Çağrı Tarakçıoğlu', comment: 'Ölçüm yok, şüpheli titreşim' }));
  const csv = s.toCSV();
  assert.equal(csv.charCodeAt(0), 0xFEFF);
  assert.equal(csv.indexOf('\uFEFF', 1), -1, 'only one BOM');
  assert.ok(csv.includes('Çağrı Tarakçıoğlu') && csv.includes('Ölçüm yok'));
  const t = M.createRecordStore(fakeStorage());
  deq(t.importJSON(s.toJSON()), { added: 1, skipped: 0 });
  deq(t.importJSON('\uFEFF' + JSON.stringify([base({ id: 'bom1' })])), { added: 1, skipped: 0 }, 'BOM-prefixed JSON accepted');
  assert.equal(t.list().find(r => r.id !== 'bom1').reviewer, 'Çağrı Tarakçıoğlu');
});

test('D5: createdAt validated; matrix compares dates, not strings', () => {
  const s = M.createRecordStore(fakeStorage());
  const now = Date.now();
  const r = s.upsert(base({ createdAt: 'yesterday' }));
  assert.ok(Math.abs(Date.parse(r.createdAt) - now) < 5000, 'invalid date on upsert -> now');
  assert.ok(!Number.isNaN(Date.parse(s.upsert(base({ createdAt: undefined })).createdAt)));
  const t = M.createRecordStore(fakeStorage());
  deq(t.importJSON(JSON.stringify([base({ id: 'a', createdAt: 'not-a-date' }), base({ id: 'b', createdAt: undefined }),
    base({ id: 'c', createdAt: '2026-13-45T99:99:00Z' }), base({ id: 'd' })])), { added: 1, skipped: 3 });
  // Offset formats: string order differs from time order.
  const m = M.createRecordStore(fakeStorage());
  m.upsert(base({ id: 'early', verdict: 'fail', createdAt: '2026-12-10T12:00:00+05:00' })); // 07:00Z
  m.upsert(base({ id: 'late', verdict: 'pass', createdAt: '2026-12-10T09:00:00+00:00' }));  // 09:00Z
  assert.equal(m.matrix()[0].V1.id, 'late');
  assert.equal(m.list().find(x => x.id === 'early').createdAt, '2026-12-10T07:00:00.000Z', 'normalised to ISO UTC');
});

test('D11: CSV guard for leading whitespace before = + - @ and tab/CR; reviewer/comment trimmed', () => {
  const s = M.createRecordStore(fakeStorage());
  const r = s.upsert(base({ reviewer: '  Nuri  ', comment: '\n  ok  \n', note: '  =1+1', output: '\tcmd', expectedText: ' @x' }));
  assert.equal(r.reviewer, 'Nuri');
  assert.equal(r.comment, 'ok');
  const row = s.toCSV().split('\r\n')[1];
  assert.ok(row.includes(",'  =1+1,"), row);
  assert.ok(row.includes(",'\tcmd"), row);
  assert.ok(row.includes(",' @x,"), row);
});
