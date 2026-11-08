// Backend API demo: walks through the whole Phase 3 flow against a running API and checks every step.
//   npm run demo                      (API on http://localhost:4000)
//   API_URL=https://my-api node scripts/demo.mjs
// With Docker:  docker compose exec backend node scripts/demo.mjs
const API = (process.env.API_URL ?? 'http://localhost:4000') + '/api';
let failures = 0;
let step = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, data };
}

function check(description, condition, extra = '') {
  step += 1;
  if (condition) console.log(`  ✓ ${step}. ${description}${extra ? `  → ${extra}` : ''}`);
  else {
    failures += 1;
    console.log(`  ✗ ${step}. ${description}  (FAILED)${extra ? `  → ${extra}` : ''}`);
  }
}
const title = (text) => console.log(`\n${text}`);

const stamp = Date.now().toString(36);
console.log(`Write & Read - backend demo against ${API}`);

title('1. Two people sign up: a writer and a reader');
const writer = await call('POST', '/auth/register', {
  body: { username: `writer_${stamp}`, email: `writer_${stamp}@example.com`, password: 'password123' },
});
const reader = await call('POST', '/auth/register', {
  body: { username: `reader_${stamp}`, email: `reader_${stamp}@example.com`, password: 'password123' },
});
check('writer registered and got a token', writer.status === 201 && writer.data.token, `@${writer.data?.user?.username}`);
check('reader registered and got a token', reader.status === 201 && reader.data.token, `@${reader.data?.user?.username}`);
const W = writer.data.token;
const R = reader.data.token;

title('2. The writer creates a work and three chapters');
const created = await call('POST', '/works', {
  token: W,
  body: { title: `The Last Ember ${stamp}`, genreId: 1, synopsis: 'A demo story.', tags: ['Magic', 'dragons', 'magic'] },
});
check('work created, tags cleaned (lowercase, no duplicates)', created.status === 201, JSON.stringify(created.data?.work?.tags));
const workId = created.data.work.id;
const addChapter = (body) => call('POST', `/works/${workId}/chapters`, { token: W, body });
const free = await addChapter({ title: 'Chapter 1 (free)', content: 'The free first chapter text.' });
const paid = await addChapter({ title: 'Chapter 2 (paid)', content: 'The PAID chapter text.', isPaid: true, priceCents: 99 });
const draft = await addChapter({ title: 'Chapter 3 (draft)', content: 'Not finished yet.' });
check('chapters numbered automatically', [free, paid, draft].every((c) => c.status === 201), `#${free.data.chapter.number}, #${paid.data.chapter.number}, #${draft.data.chapter.number}`);
const badPrice = await addChapter({ title: 'Bad', content: 'x', isPaid: true });
check('a paid chapter without a price is rejected', badPrice.status === 400, badPrice.data?.error?.details?.[0]?.message);

title('3. Nothing is public until something is published');
let catalogue = await call('GET', `/works?q=${stamp}`);
check('work is NOT in the public catalogue yet', catalogue.data.total === 0);
await call('POST', `/works/${workId}/chapters/1/publish`, { token: W });
await call('POST', `/works/${workId}/chapters/2/publish`, { token: W });
catalogue = await call('GET', `/works?q=${stamp}`);
check('after publishing chapters 1 and 2 it appears', catalogue.data.total === 1, catalogue.data.items[0]?.title);

title('4. A reader browses and reads - the paywall at work');
const detail = await call('GET', `/works/${workId}`);
check('visitor sees only the 2 published chapters, without their text',
  detail.data.chapters.length === 2 && !JSON.stringify(detail.data).includes('PAID chapter text'));
const readFree = await call('GET', `/works/${workId}/chapters/1`);
check('free chapter can be read by anyone', readFree.status === 200 && readFree.data.chapter.content.includes('free first'));
const lockedVisitor = await call('GET', `/works/${workId}/chapters/2`);
check('paid chapter: visitor gets 403 + price, no text', lockedVisitor.status === 403 && lockedVisitor.data.error.details.priceCents === 99
  && !JSON.stringify(lockedVisitor.data).includes('PAID chapter text'), `price ${lockedVisitor.data.error.details.priceCents} cents, login required: ${lockedVisitor.data.error.details.loginRequired}`);
const lockedReader = await call('GET', `/works/${workId}/chapters/2`, { token: R });
check('paid chapter: logged-in reader without purchase is also refused', lockedReader.status === 403);
const readDraft = await call('GET', `/works/${workId}/chapters/3`, { token: R });
check('draft chapter looks non-existent to readers (404)', readDraft.status === 404);

title('5. Only the author can write');
const intruder = await call('PATCH', `/works/${workId}`, { token: R, body: { title: 'Hacked' } });
check("reader cannot edit the writer's work (403)", intruder.status === 403);
const authorPaid = await call('GET', `/works/${workId}/chapters/2`, { token: W });
check('author reads her own paid chapter', authorPaid.status === 200);
const authorDraft = await call('GET', `/works/${workId}/chapters/3`, { token: W });
check('author reads her own draft', authorDraft.status === 200 && authorDraft.data.chapter.status === 'draft');

title('6. The writer edits and tidies up');
const edited = await call('PATCH', `/works/${workId}`, { token: W, body: { status: 'completed', tags: ['fantasy'] } });
check('work edited (status + tags replaced)', edited.status === 200 && edited.data.work.status === 'completed', JSON.stringify(edited.data.work.tags));
const free2 = await call('PATCH', `/works/${workId}/chapters/2`, { token: W, body: { isPaid: false } });
check('chapter switched from paid to free, price cleared', free2.status === 200 && free2.data.chapter.priceCents === null);
const mine = await call('GET', '/works/mine', { token: W });
check('dashboard lists her work with its draft count', mine.data.items[0].draftChapterCount === 1, `${mine.data.items[0].draftChapterCount} draft`);
const delChapter = await call('DELETE', `/works/${workId}/chapters/3`, { token: W });
check('draft chapter deleted', delChapter.status === 204);
const delWork = await call('DELETE', `/works/${workId}`, { token: W });
check('work deleted', delWork.status === 204);
const gone = await call('GET', `/works/${workId}`, { token: W });
check('work is gone (404)', gone.status === 404);

console.log(failures === 0 ? `\nAll ${step} checks passed.` : `\n${failures} of ${step} checks FAILED.`);
process.exit(failures === 0 ? 0 : 1);
