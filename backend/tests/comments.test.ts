import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { api, bearer, closeDatabase, createChapter, createWork, newUser, prepareDatabase, resetData } from './helpers.js';

describe('comments', () => {
  let ana: { id: number; token: string };
  let marco: { id: number; token: string };
  let workId: number;
  let chapterNumber: number; // a published chapter

  const url = (n = chapterNumber, id = workId) => `/api/works/${id}/chapters/${n}/comments`;
  const list = (n?: number, id?: number) => api().get(url(n, id));
  const post = (token: string, content: unknown, n?: number, id?: number) =>
    api().post(url(n, id)).set(bearer(token)).send({ content });

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser('ana');
    marco = await newUser('marco');
    workId = await createWork(ana.token);
    chapterNumber = await createChapter(ana.token, workId, {}, true);
  });
  after(closeDatabase);

  it('starts with an empty list that anybody can read', async () => {
    const res = await list();
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { items: [] });
  });

  it('needs a login to write a comment', async () => {
    assert.equal((await api().post(url()).send({ content: 'Hi' })).status, 401);
  });

  it('creates a comment and returns it with its author', async () => {
    const res = await post(marco.token, '  Loved this chapter!  ');
    assert.equal(res.status, 201);
    assert.equal(res.body.comment.content, 'Loved this chapter!'); // trimmed
    assert.equal(res.body.comment.author.id, marco.id);
    assert.equal(res.body.comment.author.username, 'marco');
    assert.ok(res.body.comment.createdAt);
  });

  it('lists the newest comments first, for visitors too', async () => {
    await post(marco.token, 'first');
    await post(ana.token, 'second');
    const res = await list();
    assert.equal(res.status, 200);
    assert.deepEqual(
      res.body.items.map((c: { content: string }) => c.content),
      ['second', 'first'],
    );
    assert.equal(res.body.items[0].author.username, 'ana');
  });

  it('lets anybody read the comments of a paid chapter, because they never include its text', async () => {
    const paid = await createChapter(ana.token, workId, { isPaid: true, priceCents: 99 }, true);
    assert.equal((await post(marco.token, 'Is it worth it?', paid)).status, 201);
    const res = await list(paid);
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(JSON.stringify(res.body).includes('Secret text'), false);
  });

  it('rejects empty, blank and too long comments with 400', async () => {
    for (const bad of ['', '   ', 'x'.repeat(2001), undefined, 42]) {
      const res = await post(marco.token, bad);
      assert.equal(res.status, 400, `content ${JSON.stringify(bad)?.slice(0, 20)}`);
    }
    assert.equal((await post(marco.token, 'x'.repeat(2000))).status, 201); // the limit itself is fine
  });

  it('treats a draft chapter as missing for everybody, even its author', async () => {
    const draft = await createChapter(ana.token, workId); // not published
    assert.equal((await list(draft)).status, 404);
    assert.equal((await post(marco.token, 'Hello', draft)).status, 404);
    assert.equal((await post(ana.token, 'Hello', draft)).status, 404);
  });

  it('answers 404 for an unknown chapter or work and 400 for bad numbers', async () => {
    assert.equal((await list(99)).status, 404);
    assert.equal((await list(chapterNumber, 999999)).status, 404);
    assert.equal((await post(marco.token, 'Hi', 99)).status, 404);
    assert.equal((await api().get(`/api/works/${workId}/chapters/abc/comments`)).status, 400);
  });

  it('removes the comments when the chapter is deleted', async () => {
    await post(marco.token, 'Bye');
    const del = await api().delete(`/api/works/${workId}/chapters/${chapterNumber}`).set(bearer(ana.token));
    assert.equal(del.status, 204);
    assert.equal((await list()).status, 404);
  });
});