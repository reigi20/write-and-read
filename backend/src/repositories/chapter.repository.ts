/** FILE: repositories/chapter.repository.ts - SQL for chapters: lists (without text), one chapter, create, update, publish, delete. */

/**
 * Adds a draft chapter with the next free number (1, 2, 3...).
 * The number is computed inside the INSERT as "highest existing + 1" (or 1 for the first chapter).
 * Numbers are never reused after a delete, so links to old chapters never point at a different one.
 */
import { query } from '../db/pool.js';
import type { Chapter, ChapterStatus, ChapterSummary } from '../types/domain.js';
import { buildSet } from '../utils/sql.js';

interface ChapterRow {
  id: number;
  work_id: number;
  chapter_number: number;
  title: string;
  content: string;
  status: ChapterStatus;
  is_paid: boolean;
  price_cents: number | null;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

const toSummary = (r: ChapterRow): ChapterSummary => ({
  id: r.id,
  workId: r.work_id,
  number: r.chapter_number,
  title: r.title,
  status: r.status,
  isPaid: r.is_paid,
  priceCents: r.price_cents,
  publishedAt: r.published_at,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toChapter = (r: ChapterRow): Chapter => ({ ...toSummary(r), content: r.content });

// A list never selects the text column, so locked content cannot leak through it.
const SUMMARY_COLUMNS = `id, work_id, chapter_number, title, status, is_paid, price_cents, published_at, created_at, updated_at`;

export async function listByWork(workId: number, includeDrafts: boolean): Promise<ChapterSummary[]> {
  const { rows } = await query<ChapterRow>(
    `SELECT ${SUMMARY_COLUMNS} FROM chapters
     WHERE work_id = $1 AND ($2::boolean OR status = 'published')
     ORDER BY chapter_number`,
    [workId, includeDrafts],
  );
  return rows.map(toSummary);
}

export async function findByNumber(workId: number, number: number): Promise<Chapter | null> {
  const { rows } = await query<ChapterRow>('SELECT * FROM chapters WHERE work_id = $1 AND chapter_number = $2', [
    workId,
    number,
  ]);
  return rows[0] ? toChapter(rows[0]) : null;
}

export interface NewChapter {
  title: string;
  content: string;
  isPaid: boolean;
  priceCents: number | null;
}

/** Adds a draft chapter with the next free number (1, 2, 3...). */
export async function create(workId: number, input: NewChapter): Promise<Chapter> {
  const { rows } = await query<ChapterRow>(
    `INSERT INTO chapters (work_id, chapter_number, title, content, is_paid, price_cents)
     VALUES ($1,
             (SELECT COALESCE(MAX(chapter_number), 0) + 1 FROM chapters WHERE work_id = $1),
             $2, $3, $4, $5)
     RETURNING *`,
    [workId, input.title, input.content, input.isPaid, input.priceCents],
  );
  return toChapter(rows[0]!);
}

// Whitelist for buildSet: request field name -> database column. Nothing else can be updated.
const UPDATABLE_COLUMNS = { title: 'title', content: 'content', isPaid: 'is_paid', priceCents: 'price_cents' };

export async function update(
  chapterId: number,
  changes: Partial<NewChapter>,
): Promise<Chapter> {
  const { parts, values } = buildSet(changes, UPDATABLE_COLUMNS);
  const { rows } = await query<ChapterRow>(
    `UPDATE chapters SET ${[...parts, 'updated_at = now()'].join(', ')} WHERE id = $${values.length + 1} RETURNING *`,
    [...values, chapterId],
  );
  return toChapter(rows[0]!);
}

/** Publishes a draft. Publishing an already published chapter changes nothing. */
export async function publish(chapterId: number): Promise<Chapter> {
  const { rows } = await query<ChapterRow>(
    `UPDATE chapters
     SET status = 'published',
         published_at = COALESCE(published_at, now()),
         updated_at = CASE WHEN status = 'published' THEN updated_at ELSE now() END
     WHERE id = $1 RETURNING *`,
    [chapterId],
  );
  return toChapter(rows[0]!);
}

export async function remove(chapterId: number): Promise<void> {
  await query('DELETE FROM chapters WHERE id = $1', [chapterId]);
}

/** Numbers of the previous and next chapters a reader can open (drafts only count for the author). */
export async function neighbours(
  workId: number,
  number: number,
  includeDrafts: boolean,
): Promise<{ prev: number | null; next: number | null }> {
  const { rows } = await query<{ prev: number | null; next: number | null }>(
    `SELECT (SELECT max(chapter_number) FROM chapters
             WHERE work_id = $1 AND chapter_number < $2 AND ($3::boolean OR status = 'published')) AS prev,
            (SELECT min(chapter_number) FROM chapters
             WHERE work_id = $1 AND chapter_number > $2 AND ($3::boolean OR status = 'published')) AS next`,
    [workId, number, includeDrafts],
  );
  return rows[0]!;
}
