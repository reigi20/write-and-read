import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { api, bearer, closeDatabase, createChapter, createWork, newUser, prepareDatabase, resetData } from './helpers.js';

describe('notifications', () => {
  let ana: { id: number; token: string };    // writer
  let marco: { id: number; token: string };  // follows Ana
  let lucia: { id: number; token: string };  // does not follow Ana
  let workId: number;

  const list = (token: string) => api().get('/api/notifications').set(bearer(token));
  const follow = (token: string) => api().put('/api/users/ana/follow').set(bearer(token));

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser('ana');
    marco = await newUser('marco');
    lucia = await newUser('lucia');
    workId = await createWork(ana.token);
    await follow(marco.token);
  });
  after(closeDatabase);

  it('needs a login', async () => {
    assert.equal((await api().get('/api/notifications')).status, 401);
    assert.equal((await api().post('/api/notifications/read-all')).status, 401);
    assert.equal((await api().post('/api/notifications/1/read')).status, 401);
  });

  it('notifies the followers (and only them) when a chapter is published', async () => {
    await createChapter(ana.token, workId, { title: 'Chapter one' }, true);

    const res = await list(marco.token);
    assert.equal(res.status, 200);
    assert.equal(res.body.unreadCount, 1);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].type, 'new_chapter');
    assert.equal(res.body.items[0].isRead, false);
    assert.equal(res.body.items[0].actor, null);
    assert.equal(res.body.items[0].work.id, workId);
    assert.equal(res.body.items[0].chapter.title, 'Chapter one');

    assert.equal((await list(lucia.token)).body.items.length, 0); // does not follow Ana
    assert.equal((await list(ana.token)).body.items.length, 0);   // the author is not notified
  });

  it('does not notify while the chapter is a draft', async () => {
    await createChapter(ana.token, workId); // draft
    assert.equal((await list(marco.token)).body.items.length, 0);
  });

  it('publishing the same chapter again does not repeat the notification', async () => {
    const n = await createChapter(ana.token, workId, {}, true);
    await api().post(`/api/works/${workId}/chapters/${n}/publish`).set(bearer(ana.token));
    assert.equal((await list(marco.token)).body.items.length, 1);
  });

  it('notifies the author when somebody comments, with the name of the commenter', async () => {
    const n = await createChapter(ana.token, workId, {}, true);
    await api()
      .post(`/api/works/${workId}/chapters/${n}/comments`)
      .set(bearer(lucia.token))
      .send({ content: 'Loved it!' });

    const res = await list(ana.token);
    assert.equal(res.body.unreadCount, 1);
    assert.equal(res.body.items[0].type, 'new_comment');
    assert.equal(res.body.items[0].actor.username, 'lucia');
    assert.equal(res.body.items[0].chapter.number, n);
  });

  it('does not notify the author about their own comments', async () => {
    const n = await createChapter(ana.token, workId, {}, true);
    await api()
      .post(`/api/works/${workId}/chapters/${n}/comments`)
      .set(bearer(ana.token))
      .send({ content: 'Thanks for reading' });
    assert.equal((await list(ana.token)).body.items.length, 0);
  });

  it('marks one notification as read, and repeating it is harmless', async () => {
    await createChapter(ana.token, workId, {}, true);
    const id = (await list(marco.token)).body.items[0].id;

    assert.equal((await api().post(`/api/notifications/${id}/read`).set(bearer(marco.token))).status, 204);
    assert.equal((await api().post(`/api/notifications/${id}/read`).set(bearer(marco.token))).status, 204);

    const res = await list(marco.token);
    assert.equal(res.body.items[0].isRead, true);
    assert.equal(res.body.unreadCount, 0);
  });

  it("cannot mark somebody else's notification (404) and it stays unread", async () => {
    await createChapter(ana.token, workId, {}, true);
    const id = (await list(marco.token)).body.items[0].id;

    assert.equal((await api().post(`/api/notifications/${id}/read`).set(bearer(lucia.token))).status, 404);
    assert.equal((await list(marco.token)).body.unreadCount, 1);
  });

  it('marks all of my notifications as read without touching other users', async () => {
    await follow(lucia.token);
    await createChapter(ana.token, workId, {}, true);
    await createChapter(ana.token, workId, {}, true);
    assert.equal((await list(marco.token)).body.unreadCount, 2);

    assert.equal((await api().post('/api/notifications/read-all').set(bearer(marco.token))).status, 204);
    assert.equal((await list(marco.token)).body.unreadCount, 0);
    assert.equal((await list(lucia.token)).body.unreadCount, 2);
  });
});