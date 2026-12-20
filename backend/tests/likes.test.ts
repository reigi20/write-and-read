import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { api, bearer, closeDatabase, createChapter, createWork, newUser, prepareDatabase, resetData } from './helpers.js';

describe('likes', () => {
  let ana: { id: number; token: string };
  let marco: { id: number; token: string };
  let workId: number; // Ana's work, with one published chapter

  const like = (token: string, id = workId) => api().put(`/api/works/${id}/like`).set(bearer(token));
  const unlike = (token: string, id = workId) => api().delete(`/api/works/${id}/like`).set(bearer(token));
  const detail = (token?: string) => {
    const req = api().get(`/api/works/${workId}`);
    return token ? req.set(bearer(token)) : req;
  };

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser('ana');
    marco = await newUser('marco');
    workId = await createWork(ana.token);
    await createChapter(ana.token, workId, {}, true);
  });
  after(closeDatabase);

  it('needs a login', async () => {
    assert.equal((await api().put(`/api/works/${workId}/like`)).status, 401);
    assert.equal((await api().delete(`/api/works/${workId}/like`)).status, 401);
  });

  it('adds a like and shows it as "liked by me" only to the person who gave it', async () => {
    const res = await like(marco.token);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { likeCount: 1, liked: true });

    assert.equal((await detail(marco.token)).body.likedByMe, true);
    assert.equal((await detail(ana.token)).body.likedByMe, false);
    assert.equal((await detail()).body.likedByMe, false); // visitor
    assert.equal((await detail()).body.work.likeCount, 1);
  });

  it('is idempotent: liking twice counts once', async () => {
    await like(marco.token);
    const again = await like(marco.token);
    assert.equal(again.status, 200);
    assert.deepEqual(again.body, { likeCount: 1, liked: true });
  });

  it('counts the likes of different people', async () => {
    await like(marco.token);
    const res = await like(ana.token); // the author may like their own work
    assert.deepEqual(res.body, { likeCount: 2, liked: true });
  });

  it('removes only my like, and removing it twice is harmless', async () => {
    await like(marco.token);
    await like(ana.token);

    const first = await unlike(marco.token);
    assert.equal(first.status, 200);
    assert.deepEqual(first.body, { likeCount: 1, liked: false });

    const second = await unlike(marco.token);
    assert.equal(second.status, 200);
    assert.deepEqual(second.body, { likeCount: 1, liked: false });
    assert.equal((await detail(ana.token)).body.likedByMe, true); // Ana's like is still there
  });

  it('hides a work with nothing published: 404 for others, allowed for its author', async () => {
    const hidden = await createWork(ana.token, { title: 'Draft only' });
    await createChapter(ana.token, hidden); // draft

    assert.equal((await like(marco.token, hidden)).status, 404);
    assert.equal((await unlike(marco.token, hidden)).status, 404);
    assert.equal((await like(ana.token, hidden)).status, 200);
  });

  it('answers 404 for an unknown work and 400 for a bad id', async () => {
    assert.equal((await like(marco.token, 999999)).status, 404);
    assert.equal((await like(marco.token, 'abc' as unknown as number)).status, 400);
  });

  it('removes the likes when the work is deleted', async () => {
    await like(marco.token);
    assert.equal((await api().delete(`/api/works/${workId}`).set(bearer(ana.token))).status, 204);
    assert.equal((await like(marco.token)).status, 404);
  });
});