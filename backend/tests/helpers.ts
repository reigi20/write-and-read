import './setup.js';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { migrate } from '../src/db/migrate.js';
import { pool } from '../src/db/pool.js';
import { config } from '../src/config.js';

export const app = createApp();
export const api = () => request(app);

export async function prepareDatabase() {
  if (!config.databaseUrl.endsWith('_test')) {
    throw new Error(`Refusing to run tests on "${config.databaseUrl}": it is not a test database.`);
  }
  await migrate({ log: () => {} });
  await resetData();
}

/** Empties every table except the genre list (reference data). */
export async function resetData() {
  await pool.query(
    `TRUNCATE users, tags, works, work_tags, chapters, purchases, comments, follows, work_likes, notifications
     RESTART IDENTITY CASCADE`,
  );
}

export { pool };
export const closeDatabase = () => pool.end();

export interface RegisterResult {
  status: number;
  token: string;
  user: { id: number; username: string; email: string; displayName: string };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  error: { code: string; message: string; details: any };
  credentials: { username: string; email: string; password: string };
}

/** Registers a user through the real endpoint. Success fields (user, token) or `error` are filled depending on the status. */
export async function registerUser(overrides: Partial<RegisterResult['credentials']> = {}): Promise<RegisterResult> {
  const body = {
    username: 'ana',
    email: 'ana@example.com',
    password: 'password123',
    ...overrides,
  };
  const res = await api().post('/api/auth/register').send(body);
  return { ...res.body, status: res.status, credentials: body };
}

/** Inserts a work (with chapters) straight into the database for catalogue tests. */
export async function insertWork({
  authorId,
  genreId = 1,
  title,
  chapters = [{ status: 'published' }],
  tags = [],
}: {
  authorId: number;
  genreId?: number;
  title: string;
  chapters?: { status: 'published' | 'draft' }[];
  tags?: string[];
}): Promise<number> {
  const { rows } = await pool.query(
    `INSERT INTO works (author_id, genre_id, title) VALUES ($1, $2, $3) RETURNING id`,
    [authorId, genreId, title],
  );
  const workId = rows[0].id;
  for (const [i, chapter] of chapters.entries()) {
    await pool.query(
      `INSERT INTO chapters (work_id, chapter_number, title, content, status) VALUES ($1, $2, $3, 'text', $4)`,
      [workId, i + 1, `Chapter ${i + 1}`, chapter.status],
    );
  }
  for (const tag of tags) {
    const t = await pool.query(
      `INSERT INTO tags (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
      [tag],
    );
    await pool.query('INSERT INTO work_tags (work_id, tag_id) VALUES ($1, $2)', [workId, t.rows[0].id]);
  }
  return workId;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Registers a user (username, email = username@example.com) and returns id + token. */
export async function newUser(username: string): Promise<{ id: number; token: string }> {
  const res = await registerUser({ username, email: `${username}@example.com` });
  return { id: res.user.id, token: res.token };
}

/** Creates a work through the API as the given user and returns its id. */
export async function createWork(token: string, overrides: Record<string, unknown> = {}): Promise<number> {
  const res = await api()
    .post('/api/works')
    .set(bearer(token))
    .send({ title: 'My story', genreId: 1, ...overrides });
  return res.body.work.id;
}

/** Creates a chapter through the API (as a draft) and returns its number. */
export async function createChapter(
  token: string,
  workId: number,
  overrides: Record<string, unknown> = {},
  publish = false,
): Promise<number> {
  const res = await api()
    .post(`/api/works/${workId}/chapters`)
    .set(bearer(token))
    .send({ title: 'A chapter', content: 'Secret text of the chapter.', ...overrides });
  const number: number = res.body.chapter.number;
  if (publish) await api().post(`/api/works/${workId}/chapters/${number}/publish`).set(bearer(token));
  return number;
}

/** Records a purchase straight in the database (the Stripe flow arrives in Phase 6). */
export async function insertPurchase(
  userId: number,
  workId: number,
  chapterNumber: number,
  status: 'pending' | 'completed' = 'completed',
): Promise<void> {
  const { rows } = await pool.query('SELECT id FROM chapters WHERE work_id = $1 AND chapter_number = $2', [
    workId,
    chapterNumber,
  ]);
  await pool.query(
    `INSERT INTO purchases (user_id, chapter_id, amount_cents, stripe_session_id, status) VALUES ($1, $2, 99, $3, $4)`,
    [userId, rows[0].id, `cs_test_${userId}_${workId}_${chapterNumber}_${status}`, status],
  );
}
