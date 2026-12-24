import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { api, bearer, closeDatabase, createChapter, createWork, newUser, prepareDatabase, resetData } from './helpers.js';

describe('public profiles', () => {
  let ana: { id: number; token: string };
  let marco: { id: number; token: string };
  let lucia: { id: number; token: string };

  const profile = (username = 'ana', token?: string) => {
    const req = api().get(`/api/users/${username}`);
    return token ? req.set(bearer(token)) : req;
  };

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    ana = await newUser('ana');
    marco = await newUser('marco');
    lucia = await newUser('lucia');
  });
  after(closeDatabase);

  it('is public and starts with no followers and no works', async () => {
    const res = await profile();
    assert.equal(res.status, 200);
    assert.equal(res.body.user.username, 'ana');
    assert.equal(res.body.user.followerCount, 0);
    assert.equal(res.body.following, false);
    assert.deepEqual(res.body.works, []);
  });

  it('lists only works with a published chapter', async () => {
    const visible = await createWork(ana.token, { title: 'Visible' });
    await createChapter(ana.token, visible, {}, true);
    const hidden = await createWork(ana.token, { title: 'Only a draft' });
    await createChapter(ana.token, hidden); // draft

    const res = await profile();
    assert.deepEqual(
      res.body.works.map((w: { title: string }) => w.title),
      ['Visible'],
    );
  });

  it('never exposes private data: email, password hash or draft counts', async () => {
    const workId = await createWork(ana.token);
    await createChapter(ana.token, workId, {}, true);
    await createChapter(ana.token, workId); // a draft

    const res = await profile();
    const text = JSON.stringify(res.body);
    assert.equal(res.body.user.email, undefined);
    assert.equal(text.includes('ana@example.com'), false);
    assert.equal(text.toLowerCase().includes('password'), false);
    assert.equal(text.includes('draftChapterCount'), false);
  });

  it('says whether the person asking follows this user', async () => {
    await api().put('/api/users/ana/follow').set(bearer(marco.token));

    const asMarco = await profile('ana', marco.token);
    assert.equal(asMarco.body.following, true);
    assert.equal(asMarco.body.user.followerCount, 1);

    const asLucia = await profile('ana', lucia.token);
    assert.equal(asLucia.body.following, false);
    assert.equal(asLucia.body.user.followerCount, 1);

    const asVisitor = await profile();
    assert.equal(asVisitor.body.following, false);
    assert.equal(asVisitor.body.user.followerCount, 1);
  });

  it('finds the user ignoring upper and lower case', async () => {
    assert.equal((await profile('ANA')).status, 200);
  });

  it('answers 404 for an unknown user and 400 for an invalid username', async () => {
    assert.equal((await profile('nobody')).status, 404);
    assert.equal((await profile('a!')).status, 400);
  });
});