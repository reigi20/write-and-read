/**
 * FILE: repositories/work.repository.ts - SQL for works, their tags and the "work card" shown in lists.
 * Every user-supplied value travels as a query parameter ($1, $2...), never glued into the SQL text.
 */
import { query, withTransaction } from "../db/pool.js";
import type { MyWork, WorkCard, WorkSort } from "../types/domain.js";
import { buildSet } from "../utils/sql.js";
import type {
  CreateWorkInput,
  ListWorksQuery,
  UpdateWorkInput,
} from "../validation/work.schemas.js";
import type pg from "pg";

// In LIKE searches, % and _ are wildcards. Escaping them makes a search for "50%" mean exactly that.
const escapeLike = (text: string) => text.replace(/[\\%_]/g, (ch) => `\\${ch}`);

// The sort column comes from this fixed map, never from the request text, so it is safe to put in the SQL.
const ORDER_BY: Record<WorkSort, string> = {
  likes: "like_count DESC, w.id DESC",
  followers: "follower_count DESC, w.id DESC",
  recent: "w.created_at DESC, w.id DESC",
};

/** One row of a "work card" query (snake_case, counts already converted to numbers). */
interface WorkCardRow {
  id: number;
  title: string;
  synopsis: string | null;
  cover_url: string | null;
  status: string;
  created_at: Date;
  genre_id: number;
  genre_name: string;
  author_id: number;
  username: string;
  display_name: string;
  author_avatar_url: string | null;
  tags: string[];
  like_count: number;
  follower_count: number;
  chapter_count: number;
  draft_chapter_count?: number;
  comment_count?: number;
}

const toWorkCard = (r: WorkCardRow): WorkCard => ({
  id: r.id,
  title: r.title,
  synopsis: r.synopsis,
  coverUrl: r.cover_url,
  status: r.status,
  createdAt: r.created_at,
  genre: { id: r.genre_id, name: r.genre_name },
  author: {
    id: r.author_id,
    username: r.username,
    displayName: r.display_name,
    avatarUrl: r.author_avatar_url,
  },
  tags: r.tags,
  likeCount: r.like_count,
  authorFollowerCount: r.follower_count,
  chapterCount: r.chapter_count,
});

// The columns and joins every work card needs (chapterCount counts PUBLISHED chapters only).
const CARD_COLUMNS = `w.id, w.title, w.synopsis, w.cover_url, w.status, w.created_at,
  g.id AS genre_id, g.name AS genre_name,
  u.id AS author_id, u.username, u.display_name, u.avatar_url AS author_avatar_url,
  COALESCE((SELECT json_agg(t.name ORDER BY t.name)
            FROM work_tags wt JOIN tags t ON t.id = wt.tag_id
            WHERE wt.work_id = w.id), '[]'::json) AS tags,
  (SELECT count(*) FROM work_likes wl WHERE wl.work_id = w.id) AS like_count,
  (SELECT count(*) FROM follows f WHERE f.followed_id = w.author_id) AS follower_count,
  (SELECT count(*) FROM chapters c WHERE c.work_id = w.id AND c.status = 'published') AS chapter_count`;
const CARD_FROM = `FROM works w
  JOIN users u  ON u.id = w.author_id
  JOIN genres g ON g.id = w.genre_id`;

/**
 * Public catalogue: only works with at least one published chapter are listed.
 * All user input goes through query parameters ($1, $2...) so it cannot inject SQL.
 */
export async function listPublic({
  genre,
  tag,
  q,
  sort,
  page,
  limit,
}: ListWorksQuery): Promise<{ items: WorkCard[]; total: number }> {
  // `param(x)` stores the value and returns its placeholder ("$1", "$2"...), so conditions can be
  // added one by one while the values always travel separately from the SQL text.
  const params: unknown[] = [];
  const param = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };

  const where: string[] = [
    `EXISTS (SELECT 1 FROM chapters c WHERE c.work_id = w.id AND c.status = 'published')`,
  ];
  if (genre) where.push(`w.genre_id = ${param(genre)}`);
  if (tag) {
    where.push(`EXISTS (
      SELECT 1 FROM work_tags wt JOIN tags t ON t.id = wt.tag_id
      WHERE wt.work_id = w.id AND lower(t.name) = lower(${param(tag)}))`);
  }
  if (q) {
    const pattern = param(`%${escapeLike(q)}%`);
    where.push(
      `(w.title ILIKE ${pattern} OR u.username ILIKE ${pattern} OR u.display_name ILIKE ${pattern})`,
    );
  }
  const whereSql = where.join(" AND ");

  // The count query uses the same filters but must NOT receive LIMIT/OFFSET, so keep a copy first.
  const filterParams = [...params];
  const limitParam = param(limit);
  const offsetParam = param((page - 1) * limit);

  // The page of results and the total count are independent: run them at the same time.
  const [itemsResult, totalResult] = await Promise.all([
    query<WorkCardRow>(
      `SELECT ${CARD_COLUMNS}
       ${CARD_FROM}
       WHERE ${whereSql}
       ORDER BY ${ORDER_BY[sort]}
       LIMIT ${limitParam} OFFSET ${offsetParam}`,
      params,
    ),
    query<{ total: number }>(
      `SELECT count(*) AS total ${CARD_FROM} WHERE ${whereSql}`,
      filterParams,
    ),
  ]);

  return {
    items: itemsResult.rows.map(toWorkCard),
    total: totalResult.rows[0]!.total,
  };
}

/** One work, whatever its state (the service decides who may see it). */
export async function findCard(id: number): Promise<WorkCard | null> {
  const { rows } = await query<WorkCardRow>(
    `SELECT ${CARD_COLUMNS} ${CARD_FROM} WHERE w.id = $1`,
    [id],
  );
  return rows[0] ? toWorkCard(rows[0]) : null;
}

/** The writer's own works, drafts included, most recently edited first. */
export async function listByAuthor(authorId: number): Promise<MyWork[]> {
  const { rows } = await query<WorkCardRow>(
    `SELECT ${CARD_COLUMNS},
            (SELECT count(*) FROM chapters c WHERE c.work_id = w.id AND c.status = 'draft') AS draft_chapter_count,
            (SELECT count(*) FROM comments cm JOIN chapters c ON c.id = cm.chapter_id WHERE c.work_id = w.id) AS comment_count
     ${CARD_FROM}
     WHERE w.author_id = $1
     ORDER BY w.updated_at DESC, w.id DESC`,
    [authorId],
  );
  return rows.map((r) => ({
    ...toWorkCard(r),
    draftChapterCount: r.draft_chapter_count ?? 0,
    commentCount: r.comment_count ?? 0,
  }));
}

/** Who owns the work and whether anything is published (used for visibility rules). */
export async function findVisibility(
  id: number,
): Promise<{ authorId: number; hasPublishedChapter: boolean } | null> {
  const { rows } = await query<{ author_id: number; has_published: boolean }>(
    `SELECT w.author_id,
            EXISTS (SELECT 1 FROM chapters c WHERE c.work_id = w.id AND c.status = 'published') AS has_published
     FROM works w WHERE w.id = $1`,
    [id],
  );
  const row = rows[0];
  return row
    ? { authorId: row.author_id, hasPublishedChapter: row.has_published }
    : null;
}

/** Replaces the tags of a work. Runs inside the caller's transaction. */
async function setTags(
  client: pg.PoolClient,
  workId: number,
  tagNames: string[],
): Promise<void> {
  await client.query("DELETE FROM work_tags WHERE work_id = $1", [workId]);
  if (tagNames.length === 0) return;
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO tags (name) SELECT unnest($1::text[])
     ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    [tagNames],
  );
  await client.query(
    "INSERT INTO work_tags (work_id, tag_id) SELECT $1, unnest($2::int[])",
    [workId, rows.map((r) => r.id)],
  );
}

export async function create(
  authorId: number,
  input: CreateWorkInput,
): Promise<number> {
  // Work and tags are saved in ONE transaction: if the tags fail, the work is not left half-created.
  return withTransaction(async (client) => {
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO works (author_id, genre_id, title, synopsis, cover_url)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        authorId,
        input.genreId,
        input.title,
        input.synopsis ?? null,
        input.coverUrl ?? null,
      ],
    );
    const id = rows[0]!.id;
    await setTags(client, id, input.tags);
    return id;
  });
}

const UPDATABLE_COLUMNS = {
  title: "title",
  genreId: "genre_id",
  synopsis: "synopsis",
  coverUrl: "cover_url",
  status: "status",
};

export async function update(
  id: number,
  changes: UpdateWorkInput,
): Promise<void> {
  await withTransaction(async (client) => {
    const { parts, values } = buildSet(changes, UPDATABLE_COLUMNS);
    await client.query(
      `UPDATE works SET ${[...parts, "updated_at = now()"].join(", ")} WHERE id = $${values.length + 1}`,
      [...values, id],
    );
    if (changes.tags !== undefined) await setTags(client, id, changes.tags);
  });
}

/** Deletes the work; its chapters, tags and likes go with it (ON DELETE CASCADE). */
export async function remove(id: number): Promise<void> {
  await query("DELETE FROM works WHERE id = $1", [id]);
}

export async function likeStatus(
  userId: number,
  workId: number,
): Promise<{ likeCount: number; liked: boolean }> {
  const { rows } = await query<{ like_count: number; liked: boolean }>(
    `SELECT count(*)::int                       AS like_count,
    COALESCE(bool_or(user_id = $1), false) AS liked
    FROM work_likes
    WHERE work_id = $2`,
    [userId, workId],
  );
  const row = rows[0]!;
  return { likeCount: row.like_count, liked: row.liked };
}

export async function addLike(userId: number, workId: number): Promise<void> {
  await query(
    `INSERT INTO work_likes (user_id, work_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [userId, workId],
  );
}

export async function removeLike(
  userId: number,
  workId: number,
): Promise<void> {
  await query(`DELETE FROM work_likes WHERE user_id = $1 AND work_id = $2`, [
    userId,
    workId,
  ]);
}

export async function listPublicByAuthor(
  authorId: number,
): Promise<WorkCard[]> {
  const { rows } = await query<WorkCardRow>(
    `SELECT ${CARD_COLUMNS}
     ${CARD_FROM}
     WHERE w.author_id = $1 
     AND EXISTS (SELECT 1 FROM chapters c WHERE c.work_id = w.id AND c.status = 'published')
     ORDER BY w.created_at DESC`,
    [authorId],
  );
  return rows.map(toWorkCard);
}

export async function listFromFollowed(
  userId: number,
  limit = 12,
): Promise<WorkCard[]> {
  const { rows } = await query<WorkCardRow>(
    `SELECT ${CARD_COLUMNS}
     ${CARD_FROM}
     WHERE w.author_id IN (SELECT followed_id FROM follows WHERE follower_id = $1)
       AND EXISTS (SELECT 1 FROM chapters c WHERE c.work_id = w.id AND c.status = 'published')
     ORDER BY w.created_at DESC
     LIMIT $2`,
    [userId, limit],
  );
  return rows.map(toWorkCard);
}
