import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { api, closeDatabase, insertWork, pool, prepareDatabase, registerUser, resetData } from './helpers.js';

describe('genres and the public catalogue', () => {
  let authorId: number;

  before(prepareDatabase);
  beforeEach(async () => {
    await resetData();
    authorId = (await registerUser()).user.id;
  });
  after(closeDatabase);

  it('GET /api/genres lists the seeded genres', async () => {
    const res = await api().get('/api/genres');
    assert.equal(res.status, 200);
    assert.ok(res.body.items.length >= 10);
    assert.ok(res.body.items.some((g: { name: string }) => g.name === 'Fantasy'));
  });

  it('GET /api/works is empty at first, with pagination info', async () => {
    const res = await api().get('/api/works');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { items: [], page: 1, limit: 20, total: 0, totalPages: 1 });
  });

  it('lists works that have a published chapter and hides drafts-only works', async () => {
    await insertWork({ authorId, title: 'Visible work', chapters: [{ status: 'published' }, { status: 'draft' }] });
    await insertWork({ authorId, title: 'Hidden work', chapters: [{ status: 'draft' }] });
    const res = await api().get('/api/works');
    assert.equal(res.body.total, 1);
    const [work] = res.body.items;
    assert.equal(work.title, 'Visible work');
    assert.equal(work.chapterCount, 1);
    assert.equal(work.author.username, 'ana');
    assert.equal(work.genre.name, 'Fantasy');
    assert.equal(work.likeCount, 0);
  });

  it('filters by genre, tag and search text', async () => {
    await insertWork({ authorId, genreId: 1, title: 'Dragon Tale', tags: ['dragons'] });
    await insertWork({ authorId, genreId: 2, title: 'Love Letters', tags: ['letters'] });

    const byGenre = await api().get('/api/works?genre=2');
    assert.deepEqual(byGenre.body.items.map((w: { title: string }) => w.title), ['Love Letters']);

    const byTag = await api().get('/api/works?tag=DRAGONS');
    assert.deepEqual(byTag.body.items.map((w: { title: string }) => w.title), ['Dragon Tale']);

    const byText = await api().get('/api/works?q=letters');
    assert.deepEqual(byText.body.items.map((w: { title: string }) => w.title), ['Love Letters']);
  });

  it('treats % and _ in the search text as plain characters', async () => {
    await insertWork({ authorId, title: 'Plain title' });
    assert.equal((await api().get('/api/works?q=%25')).body.total, 0);
    assert.equal((await api().get('/api/works?q=_')).body.total, 0);
  });

  it('sorts by likes and paginates', async () => {
    const first = await insertWork({ authorId, title: 'A' });
    await insertWork({ authorId, title: 'B' });
    await insertWork({ authorId, title: 'C' });
    await pool.query('INSERT INTO work_likes (user_id, work_id) VALUES ($1, $2)', [authorId, first]);

    const byLikes = await api().get('/api/works?sort=likes&limit=2');
    assert.equal(byLikes.body.items[0].title, 'A');
    assert.equal(byLikes.body.items[0].likeCount, 1);
    assert.equal(byLikes.body.items.length, 2);
    assert.equal(byLikes.body.totalPages, 2);

    const page2 = await api().get('/api/works?sort=recent&limit=2&page=2');
    assert.deepEqual(page2.body.items.map((w: { title: string }) => w.title), ['A']);
  });

  it('rejects invalid query parameters with 400', async () => {
    const res = await api().get('/api/works?sort=banana&limit=500');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });
});
