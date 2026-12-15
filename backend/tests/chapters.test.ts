import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  api,
  bearer,
  closeDatabase,
  createChapter,
  createWork,
  insertPurchase,
  newUser,
  prepareDatabase,
  resetData,
} from './helpers.js';

const SECRET = 'Secret text of the chapter.';

describe('chapters and the paywall', () => {
  let ana: { id: number; token: string }; // the author
  let marco: { id: number; token: string }; // a reader
  let workId: number;

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser('ana');
    marco = await newUser('marco');
    workId = await createWork(ana.token);
  });
  after(closeDatabase);

  const chapters = (n?: number) => `/api/works/${workId}/chapters${n === undefined ? '' : `/${n}`}`;

  describe('creating chapters', () => {
    it('numbers chapters 1, 2, 3 automatically and starts them as drafts', async () => {
      for (const expected of [1, 2, 3]) {
        const res = await api().post(chapters()).set(bearer(ana.token)).send({ title: `C${expected}`, content: 'text' });
        assert.equal(res.status, 201);
        assert.equal(res.body.chapter.number, expected);
        assert.equal(res.body.chapter.status, 'draft');
        assert.equal(res.body.chapter.isPaid, false);
      }
    });

    it('is only allowed for the author', async () => {
      const body = { title: 'x', content: 'y' };
      assert.equal((await api().post(chapters()).send(body)).status, 401);
      assert.equal((await api().post(chapters()).set(bearer(marco.token)).send(body)).status, 403);
      assert.equal((await api().post('/api/works/99999/chapters').set(bearer(ana.token)).send(body)).status, 404);
    });

    it('enforces the price rules with clear messages', async () => {
      const post = (extra: object) =>
        api().post(chapters()).set(bearer(ana.token)).send({ title: 'x', content: 'y', ...extra });
      const paidNoPrice = await post({ isPaid: true });
      assert.equal(paidNoPrice.status, 400);
      assert.equal(paidNoPrice.body.error.details[0].field, 'priceCents');
      assert.equal((await post({ isPaid: false, priceCents: 99 })).status, 400);
      assert.equal((await post({ isPaid: true, priceCents: 10 })).status, 400); // below Stripe's minimum
      assert.equal((await post({ isPaid: true, priceCents: 9.5 })).status, 400);
      assert.equal((await post({ isPaid: true, priceCents: 98 })).status, 400);
      const ok = await post({ isPaid: true, priceCents: 99 });
      assert.equal(ok.status, 201);
      assert.equal(ok.body.chapter.priceCents, 99);
    });
  });

  describe('GET /chapters/:number - the paywall rule', () => {
    let freeNo: number;
    let paidNo: number;
    let draftNo: number;

    beforeEach(async () => {
      freeNo = await createChapter(ana.token, workId, { title: 'Free one' }, true);
      paidNo = await createChapter(ana.token, workId, { title: 'Paid one', isPaid: true, priceCents: 99 }, true);
      draftNo = await createChapter(ana.token, workId, { title: 'Draft one' });
    });

    it('gives a free published chapter to anybody, with previous/next links', async () => {
      const res = await api().get(chapters(freeNo));
      assert.equal(res.status, 200);
      assert.equal(res.body.chapter.content, SECRET);
      assert.equal(res.body.prevNumber, null);
      assert.equal(res.body.nextNumber, paidNo);
    });

    it('answers 403 with the price - and no text - to a visitor on a paid chapter', async () => {
      const res = await api().get(chapters(paidNo));
      assert.equal(res.status, 403);
      assert.equal(res.body.error.code, 'FORBIDDEN');
      assert.equal(res.body.error.details.priceCents, 99);
      assert.equal(res.body.error.details.loginRequired, true);
      assert.equal(JSON.stringify(res.body).includes(SECRET), false);
    });

    it('answers 403 to a logged-in reader who has not bought it', async () => {
      const res = await api().get(chapters(paidNo)).set(bearer(marco.token));
      assert.equal(res.status, 403);
      assert.equal(res.body.error.details.loginRequired, false);
      assert.equal(JSON.stringify(res.body).includes(SECRET), false);
    });

    it('does not unlock the chapter for a pending (unpaid) purchase', async () => {
      await insertPurchase(marco.id, workId, paidNo, 'pending');
      assert.equal((await api().get(chapters(paidNo)).set(bearer(marco.token))).status, 403);
    });

    it('unlocks the chapter for a completed purchase - for that reader only', async () => {
      await insertPurchase(marco.id, workId, paidNo, 'completed');
      const bought = await api().get(chapters(paidNo)).set(bearer(marco.token));
      assert.equal(bought.status, 200);
      assert.equal(bought.body.chapter.content, SECRET);
      const other = await newUser('lucia');
      assert.equal((await api().get(chapters(paidNo)).set(bearer(other.token))).status, 403);
    });

    it('always gives the author everything, drafts and paid chapters included', async () => {
      assert.equal((await api().get(chapters(paidNo)).set(bearer(ana.token))).status, 200);
      const draft = await api().get(chapters(draftNo)).set(bearer(ana.token));
      assert.equal(draft.status, 200);
      assert.equal(draft.body.chapter.status, 'draft');
    });

    it('makes a draft look like it does not exist to everybody else', async () => {
      assert.equal((await api().get(chapters(draftNo))).status, 404);
      assert.equal((await api().get(chapters(draftNo)).set(bearer(marco.token))).status, 404);
    });

    it('answers 404 for a missing chapter or work and 400 for a bad number', async () => {
      assert.equal((await api().get(chapters(99))).status, 404);
      assert.equal((await api().get('/api/works/99999/chapters/1')).status, 404);
      assert.equal((await api().get(`/api/works/${workId}/chapters/abc`)).status, 400);
    });

    it('skips drafts in the next/previous links for readers', async () => {
      const res = await api().get(chapters(paidNo)).set(bearer(ana.token));
      assert.equal(res.body.nextNumber, draftNo); // the author can step into the draft
      await insertPurchase(marco.id, workId, paidNo);
      const reader = await api().get(chapters(paidNo)).set(bearer(marco.token));
      assert.equal(reader.body.nextNumber, null); // a reader cannot
    });
  });

  describe('GET /chapters (the list)', () => {
    it('shows visitors published chapters without text, and the author everything', async () => {
      await createChapter(ana.token, workId, { title: 'Pub', isPaid: true, priceCents: 99 }, true);
      await createChapter(ana.token, workId, { title: 'Draft' });
      const visitor = await api().get(chapters());
      assert.deepEqual(visitor.body.items.map((c: { title: string }) => c.title), ['Pub']);
      assert.equal(visitor.body.items[0].priceCents, 99);
      assert.equal('content' in visitor.body.items[0], false);
      const author = await api().get(chapters()).set(bearer(ana.token));
      assert.equal(author.body.items.length, 2);
    });
  });

  describe('PATCH /chapters/:number', () => {
    it('edits title and text', async () => {
      const n = await createChapter(ana.token, workId);
      const res = await api().patch(chapters(n)).set(bearer(ana.token)).send({ title: 'Better title', content: 'New text' });
      assert.equal(res.status, 200);
      assert.equal(res.body.chapter.title, 'Better title');
      assert.equal(res.body.chapter.content, 'New text');
    });

    it('switches between free and paid while keeping the price rule', async () => {
      const n = await createChapter(ana.token, workId);
      const patch = (body: object) => api().patch(chapters(n)).set(bearer(ana.token)).send(body);

      assert.equal((await patch({ isPaid: true })).status, 400); // paid needs a price
      assert.equal((await patch({ priceCents: 99 })).status, 400); // chapter is free
      const paid = await patch({ isPaid: true, priceCents: 150 });
      assert.equal(paid.body.chapter.priceCents, 150);
      const repriced = await patch({ priceCents: 200 });
      assert.equal(repriced.body.chapter.priceCents, 200);
      const free = await patch({ isPaid: false });
      assert.equal(free.body.chapter.isPaid, false);
      assert.equal(free.body.chapter.priceCents, null);
    });

    it('is only allowed for the author', async () => {
      const n = await createChapter(ana.token, workId);
      assert.equal((await api().patch(chapters(n)).set(bearer(marco.token)).send({ title: 'x' })).status, 403);
      assert.equal((await api().patch(chapters(99)).set(bearer(ana.token)).send({ title: 'x' })).status, 404);
    });
  });

  describe('POST /chapters/:number/publish', () => {
    it('publishes a draft, sets the date, and is harmless when repeated', async () => {
      const n = await createChapter(ana.token, workId);
      const first = await api().post(`${chapters(n)}/publish`).set(bearer(ana.token));
      assert.equal(first.status, 200);
      assert.equal(first.body.chapter.status, 'published');
      assert.ok(first.body.chapter.publishedAt);
      const second = await api().post(`${chapters(n)}/publish`).set(bearer(ana.token));
      assert.equal(second.body.chapter.publishedAt, first.body.chapter.publishedAt);
    });

    it('is only allowed for the author', async () => {
      const n = await createChapter(ana.token, workId);
      assert.equal((await api().post(`${chapters(n)}/publish`).set(bearer(marco.token))).status, 403);
      assert.equal((await api().post(`${chapters(n)}/publish`)).status, 401);
    });
  });

  describe('DELETE /chapters/:number', () => {
    it('deletes a chapter; the next new chapter does not reuse its number', async () => {
      const one = await createChapter(ana.token, workId);
      const two = await createChapter(ana.token, workId);
      assert.equal((await api().delete(chapters(one)).set(bearer(ana.token))).status, 204);
      assert.equal((await api().get(chapters(one)).set(bearer(ana.token))).status, 404);
      assert.equal(await createChapter(ana.token, workId), two + 1);
    });

    it('refuses (409) to delete a chapter a reader has bought', async () => {
      const n = await createChapter(ana.token, workId, { isPaid: true, priceCents: 99 }, true);
      await insertPurchase(marco.id, workId, n);
      const res = await api().delete(chapters(n)).set(bearer(ana.token));
      assert.equal(res.status, 409);
      assert.equal((await api().get(chapters(n)).set(bearer(marco.token))).status, 200); // still readable
    });

    it('is only allowed for the author', async () => {
      const n = await createChapter(ana.token, workId);
      assert.equal((await api().delete(chapters(n)).set(bearer(marco.token))).status, 403);
    });
  });
});
