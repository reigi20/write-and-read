/** FILE: repositories/purchase.repository.ts - SQL for the purchases table (who bought which chapter). */
import { query } from '../db/pool.js';

/** True when the reader has a COMPLETED purchase of this chapter. */
export async function hasCompleted(userId: number, chapterId: number): Promise<boolean> {
  const { rows } = await query(
    `SELECT 1 FROM purchases WHERE user_id = $1 AND chapter_id = $2 AND status = 'completed'`,
    [userId, chapterId],
  );
  return rows.length > 0;
}

/** True when ANY purchase row (even pending) points at this chapter. Such a chapter must not be deleted. */
export async function existsForChapter(chapterId: number): Promise<boolean> {
  const { rows } = await query('SELECT 1 FROM purchases WHERE chapter_id = $1 LIMIT 1', [chapterId]);
  return rows.length > 0;
}

/** True when any chapter of the work has been bought. Such a work must not be deleted. */
export async function existsForWork(workId: number): Promise<boolean> {
  const { rows } = await query(
    `SELECT 1 FROM purchases p JOIN chapters c ON c.id = p.chapter_id WHERE c.work_id = $1 LIMIT 1`,
    [workId],
  );
  return rows.length > 0;
}
