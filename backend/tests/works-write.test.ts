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

describe('writer area: works', () => {
  let ana: { id: number; token: string };
  let marco: { id: number; token: string };

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser('ana');
    marco = await newUser('marco');
  });
  after(closeDatabase);

  describe('POST /api/works', () => {
    it('needs a login', async () => {
      const res = await api().post('/api/works').send({ title: 'x', genreId: 1 });
      assert.equal(res.status, 401);
    });

    it('creates a work owned by the caller, with clean tags', async () => {
      const res = await api()
        .post('/api/works')
        .set(bearer(ana.token))
        .send({ title: '  The Last Ember ', genreId: 1, synopsis: 'A dragon tale', tags: ['Magic', ' magic ', 'Dragons'] });
      assert.equal(res.status, 201);
      assert.equal(res.body.work.title, 'The Last Ember');
      assert.equal(res.body.work.author.username, 'ana');
      assert.equal(res.body.work.genre.name, 'Fantasy');
      assert.deepEqual(res.body.work.tags, ['dragons', 'magic']); // lowercase, no duplicates, sorted
      assert.equal(res.body.work.chapterCount, 0);
    });

    it('stays out of the public catalogue until a chapter is published', async () => {
      const workId = await createWork(ana.token);
      assert.equal((await api().get('/api/works')).body.total, 0);
      await createChapter(ana.token, workId, {}, true);
      assert.equal((await api().get('/api/works')).body.total, 1);
    });

    it('rejects bad data with field errors', async () => {
      const res = await api()
        .post('/api/works')
        .set(bearer(ana.token))
        .send({ title: '', genreId: 'x', coverUrl: 'javascript:alert(1)' });
      assert.equal(res.status, 400);
      const fields = res.body.error.details.map((d: { field: string }) => d.field).sort();
      assert.deepEqual(fields, ['coverUrl', 'genreId', 'title']);
    });

    it('rejects an unknown genre with 400 (not a server error)', async () => {
      const res = await api().post('/api/works').set(bearer(ana.token)).send({ title: 'x', genreId: 9999 });
      assert.equal(res.status, 400);
      assert.equal(res.body.error.details[0].field, 'genreId');
    });
  });

  describe('GET /api/works/mine', () => {
    it("lists only the caller's works, drafts included, with a draft count", async () => {
      const mine = await createWork(ana.token, { title: 'Mine' });
      await createChapter(ana.token, mine, {}, true);
      await createChapter(ana.token, mine); // draft
      await createWork(marco.token, { title: 'Not mine' });

      const res = await api().get('/api/works/mine').set(bearer(ana.token));
      assert.equal(res.status, 200);
      assert.equal(res.body.items.length, 1);
      assert.equal(res.body.items[0].title, 'Mine');
      assert.equal(res.body.items[0].chapterCount, 1);
      assert.equal(res.body.items[0].draftChapterCount, 1);
    });
  });

  describe('GET /api/works/:id', () => {
    it('hides a work with nothing published from visitors, but not from its author', async () => {
      const workId = await createWork(ana.token);
      await createChapter(ana.token, workId); // draft only
      assert.equal((await api().get(`/api/works/${workId}`)).status, 404);
      assert.equal((await api().get(`/api/works/${workId}`).set(bearer(marco.token))).status, 404);
      const own = await api().get(`/api/works/${workId}`).set(bearer(ana.token));
      assert.equal(own.status, 200);
      assert.equal(own.body.chapters.length, 1);
    });

    it('shows visitors only the published chapters, and never their text', async () => {
      const workId = await createWork(ana.token);
      await createChapter(ana.token, workId, { title: 'One' }, true);
      await createChapter(ana.token, workId, { title: 'Two (draft)' });
      const res = await api().get(`/api/works/${workId}`);
      assert.equal(res.status, 200);
      assert.deepEqual(res.body.chapters.map((c: { title: string }) => c.title), ['One']);
      assert.equal(JSON.stringify(res.body).includes('Secret text'), false);
    });

    it('answers 404 for an unknown id and 400 for a bad id', async () => {
      assert.equal((await api().get('/api/works/99999')).status, 404);
      assert.equal((await api().get('/api/works/abc')).status, 400);
    });
  });

  describe('PATCH /api/works/:id', () => {
    it('lets the author change fields and replace the tags', async () => {
      const workId = await createWork(ana.token, { tags: ['old'] });
      const res = await api()
        .patch(`/api/works/${workId}`)
        .set(bearer(ana.token))
        .send({ title: 'New title', status: 'completed', genreId: 2, tags: ['new'], synopsis: null });
      assert.equal(res.status, 200);
      assert.equal(res.body.work.title, 'New title');
      assert.equal(res.body.work.status, 'completed');
      assert.equal(res.body.work.genre.name, 'Romance');
      assert.deepEqual(res.body.work.tags, ['new']);
    });

    it('does not touch fields that were not sent', async () => {
      const workId = await createWork(ana.token, { synopsis: 'Keep me', tags: ['keep'] });
      const res = await api().patch(`/api/works/${workId}`).set(bearer(ana.token)).send({ title: 'Only title' });
      assert.equal(res.body.work.synopsis, 'Keep me');
      assert.deepEqual(res.body.work.tags, ['keep']);
    });

    it("refuses another user's edit (403), a missing work (404) and an empty body (400)", async () => {
      const workId = await createWork(ana.token);
      assert.equal((await api().patch(`/api/works/${workId}`).set(bearer(marco.token)).send({ title: 'Hacked' })).status, 403);
      assert.equal((await api().patch('/api/works/99999').set(bearer(ana.token)).send({ title: 'x' })).status, 404);
      assert.equal((await api().patch(`/api/works/${workId}`).set(bearer(ana.token)).send({})).status, 400);
      assert.equal((await api().patch(`/api/works/${workId}`).send({ title: 'x' })).status, 401);
    });
  });

  describe('DELETE /api/works/:id', () => {
    it('deletes the work and its chapters', async () => {
      const workId = await createWork(ana.token);
      await createChapter(ana.token, workId, {}, true);
      assert.equal((await api().delete(`/api/works/${workId}`).set(bearer(ana.token))).status, 204);
      assert.equal((await api().get(`/api/works/${workId}`).set(bearer(ana.token))).status, 404);
    });

    it("refuses another user's delete (403)", async () => {
      const workId = await createWork(ana.token);
      assert.equal((await api().delete(`/api/works/${workId}`).set(bearer(marco.token))).status, 403);
    });

    it('refuses (409) when a reader has bought a chapter', async () => {
      const workId = await createWork(ana.token);
      const n = await createChapter(ana.token, workId, { isPaid: true, priceCents: 99 }, true);
      await insertPurchase(marco.id, workId, n);
      const res = await api().delete(`/api/works/${workId}`).set(bearer(ana.token));
      assert.equal(res.status, 409);
      assert.equal(res.body.error.code, 'CONFLICT');
    });
  });
});
