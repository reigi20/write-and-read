/** FILE: repositories/notification.repository.ts - SQL for the notifications table. */
import { query } from '../db/pool.js';
import type { Notification } from '../types/domain.js';

interface NotificationRow {
  id: number;
  type: 'new_chapter' | 'new_comment';
  is_read: boolean;
  created_at: Date;
  actor_username: string | null;
  actor_display_name: string | null;
  work_id: number;
  work_title: string;
  chapter_number: number;
  chapter_title: string;
}

const toNotification = (r: NotificationRow): Notification => ({
  id: r.id,
  type: r.type,
  isRead: r.is_read,
  createdAt: r.created_at.toISOString(),
  actor: r.actor_username ? { username: r.actor_username, displayName: r.actor_display_name ?? r.actor_username } : null,
  work: { id: r.work_id, title: r.work_title },
  chapter: { number: r.chapter_number, title: r.chapter_title },
});

/** One notification for every follower of the author, in a single query (no loop). */
export async function createForFollowers(authorId: number, chapterId: number): Promise<void> {
  await query(
    `INSERT INTO notifications (user_id, type, chapter_id)
     SELECT follower_id, 'new_chapter', $2 FROM follows WHERE followed_id = $1`,
    [authorId, chapterId],
  );
}

/** One notification for the author of the work when somebody comments. */
export async function createForComment(recipientId: number, chapterId: number, commentId: number): Promise<void> {
  await query(
    `INSERT INTO notifications (user_id, type, chapter_id, comment_id) VALUES ($1, 'new_comment', $2, $3)`,
    [recipientId, chapterId, commentId],
  );
}

/** The 50 most recent notifications of one user. LEFT JOINs because "new_chapter" has no comment. */
export async function listForUser(userId: number): Promise<Notification[]> {
  const { rows } = await query<NotificationRow>(
    `SELECT n.id, n.type, n.is_read, n.created_at,
            u.username     AS actor_username,
            u.display_name AS actor_display_name,
            w.id           AS work_id,
            w.title        AS work_title,
            c.chapter_number AS chapter_number,
            c.title        AS chapter_title
     FROM notifications n
     JOIN chapters c      ON c.id = n.chapter_id
     JOIN works w         ON w.id = c.work_id
     LEFT JOIN comments cm ON cm.id = n.comment_id
     LEFT JOIN users u     ON u.id = cm.user_id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC, n.id DESC
     LIMIT 50`,
    [userId],
  );
  return rows.map(toNotification);
}

export async function unreadCount(userId: number): Promise<number> {
  const { rows } = await query<{ count: number }>(
    `SELECT count(*)::int AS count FROM notifications WHERE user_id = $1 AND NOT is_read`,
    [userId],
  );
  return rows[0]!.count;
}

/** Marks ONE notification as read. The user_id in the WHERE stops people touching other people's. Returns rows changed. */
export async function markRead(userId: number, id: number): Promise<number> {
  const res = await query(`UPDATE notifications SET is_read = true WHERE id = $2 AND user_id = $1`, [userId, id]);
  return res.rowCount ?? 0;
}

export async function markAllRead(userId: number): Promise<void> {
  await query(`UPDATE notifications SET is_read = true WHERE user_id = $1 AND NOT is_read`, [userId]);
}