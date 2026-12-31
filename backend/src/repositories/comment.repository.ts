/** FILE: repositories/comment.repository.ts - SQL for comments: list a chapter's comments and add a new one.
 */
import { query } from "../db/pool.js";
import type { Comment } from "../types/domain.js";

interface CommentRow {
  id: number;
  content: string;
  created_at: Date;
  user_id: number;
  username: string;
  display_name: string;
    author_avatar_url: string | null;
}

const toComment = (r: CommentRow): Comment => ({
  id: r.id,
  content: r.content,
  createdAt: r.created_at,
  author: { id: r.user_id, username: r.username, displayName: r.display_name, avatarUrl: r.author_avatar_url},
});

export async function listByChapter(chapterId: number): Promise<Comment[]> {
  const { rows } = await query<CommentRow>(
    `SELECT c.id, c.content, c.created_at,
        u.id AS user_id, u.username, u.display_name, u.avatar_url AS author_avatar_url
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.chapter_id = $1 
    ORDER BY c.created_at DESC, c.id DESC
    LIMIT 200`,
    [chapterId],
  );
  return rows.map(toComment);
}

export async function create(
  chapterId: number,
  userId: number,
  content: string,
): Promise<number> {
  const { rows } = await query<{ id: number }>(
    `INSERT INTO comments (chapter_id, user_id, content) VALUES ($1, $2, $3) RETURNING id`,
    [chapterId, userId, content],
  );
  return rows[0]!.id;
}

export async function findById(id: number): Promise<Comment> {
  const { rows } = await query<CommentRow>(
    `SELECT c.id, c.content, c.created_at,
       u.id AS user_id, u.username, u.display_name, u.avatar_url AS author_avatar_url
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.id = $1`,
    [id],
  );
  return toComment(rows[0]!);
}
