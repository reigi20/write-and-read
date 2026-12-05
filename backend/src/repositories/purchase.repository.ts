import type { PurchaseItem } from '../types/domain.js';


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

export async function createPending(userId: number, chapterId: number, amountCents: number, stripeSessionId:string): Promise<void>{
  await query(
    `INSERT INTO purchases (user_id, chapter_id, amount_cents, stripe_session_id)
     VALUES ($1,$2,$3,$4)`,
    [userId, chapterId, amountCents, stripeSessionId],
  );
}

export async function markCompleted(stripeSessionId: string): Promise<void> {
  await query(
    `UPDATE purchases SET status = 'completed' WHERE stripe_session_id = $1 AND status = 'pending'`,
    [stripeSessionId],
  );
}

export async function markFailed(stripeSessionId: string): Promise<void> {
  await query(
    `UPDATE purchases SET status = 'failed' WHERE stripe_session_id = $1 AND status = 'pending'`,
    [stripeSessionId],
  );
}

interface PurchaseRow {
  id: number;
  amount_cents: number;
  currency: string;
  created_at: Date;
  work_id: number;
  work_title: string;
  chapter_number: number;
  chapter_title: string;
}

/** The completed purchases of a reader, newest first. */
export async function listCompletedByUser(userId: number): Promise<PurchaseItem[]> {
  const { rows } = await query<PurchaseRow>(
    `SELECT p.id, p.amount_cents, p.currency, p.created_at,
            w.id AS work_id, w.title AS work_title,
            c.chapter_number, c.title AS chapter_title
     FROM purchases p
     JOIN chapters c ON c.id = p.chapter_id
     JOIN works w ON w.id = c.work_id
     WHERE p.user_id = $1 AND p.status = 'completed'
     ORDER BY p.created_at DESC`,
    [userId],
  );
  return rows.map((r) => ({
    id: r.id,
    amountCents: r.amount_cents,
    currency: r.currency,
    purchasedAt: r.created_at,
    work: { id: r.work_id, title: r.work_title },
    chapter: { number: r.chapter_number, title: r.chapter_title },
  }));
}