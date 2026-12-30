/**
 * FILE: services/chapter.service.ts - business rules for chapters, including THE PAYWALL (getForReader).
 * This is the most important file for the project's main idea: the server decides who may read
 * a chapter; the frontend only shows what the server allows.
 */

import * as chapters from '../repositories/chapter.repository.js';
import * as purchases from '../repositories/purchase.repository.js';
import * as works from '../repositories/work.repository.js';
import type { Chapter, ChapterForReader, ChapterSummary } from '../types/domain.js';
import { conflict, HttpError, notFound } from '../utils/httpError.js';
import { isPgError, UNIQUE_VIOLATION } from '../utils/pgError.js';
import { priceRuleError, type CreateChapterInput, type UpdateChapterInput } from '../validation/chapter.schemas.js';
import * as payments from './payment.service.js';
import { assertAuthor } from './work.service.js';
import * as notifications from '../repositories/notification.repository.js';

const validationError = (field: string, message: string) =>
  new HttpError(400, 'VALIDATION_ERROR', 'Invalid request data', [{ field, message }]);

/** Chapter list of a work (no text). Visitors see published chapters only. */
export async function list(workId: number, viewerId?: number): Promise<ChapterSummary[]> {
  const info = await works.findVisibility(workId);
  if (!info) throw notFound('Work not found');
  // Authors also see their drafts; everybody else only sees published chapters.
  const isAuthor = viewerId === info.authorId;
  if (!isAuthor && !info.hasPublishedChapter) throw notFound('Work not found');
  return chapters.listByWork(workId, isAuthor);
}

export async function create(workId: number, userId: number, input: CreateChapterInput): Promise<Chapter> {
  await assertAuthor(workId, userId);
  try {
    return await chapters.create(workId, {
      title: input.title,
      content: input.content,
      isPaid: input.isPaid,
      priceCents: input.isPaid ? (input.priceCents ?? null) : null, // a free chapter never keeps a price
    });
  } catch (err) {
    // Two chapters created at the very same moment got the same number: ask the client to retry.
    if (isPgError(err) && err.code === UNIQUE_VIOLATION) throw conflict('Chapter number was taken, please try again');
    throw err;
  }
}

/**
 * THE PAYWALL. Who gets the text of a chapter:
 *   - the author: always (drafts included);
 *   - anyone, if the chapter is published and free;
 *   - a reader with a completed purchase, if it is published and paid.
 * Everybody else gets 403 with the price (and never the text). Drafts look like "not found" to non-authors.
 */
export async function getForReader(workId: number, number: number, viewerId?: number): Promise<ChapterForReader> {
  const info = await works.findVisibility(workId);
  if (!info) throw notFound('Work not found');
  const chapter = await chapters.findByNumber(workId, number);
  if (!chapter) throw notFound('Chapter not found');

  const isAuthor = viewerId === info.authorId;
  if (!isAuthor) {
    if (chapter.status !== 'published') throw notFound('Chapter not found');
    if (chapter.isPaid) {
      // viewerId is undefined for visitors who are not logged in: they cannot own anything.
      const owns = viewerId !== undefined && (await payments.hasPurchased(viewerId, chapter.id));
      if (!owns) {
        // 403 with the price in `details` (no text!). The frontend uses it to draw the "locked" card.
        throw new HttpError(403, 'FORBIDDEN', 'This chapter must be purchased to read it', {
          chapterNumber: chapter.number,
          priceCents: chapter.priceCents,
          currency: 'EUR',
          loginRequired: viewerId === undefined, // true -> show "Log in"; false -> show "Buy"
        });
      }
    }
  }

  // Only reached when reading is allowed. prev/next let the reader move between chapters.
  const { prev, next } = await chapters.neighbours(workId, number, isAuthor);
  return { chapter, prevNumber: prev, nextNumber: next };
}

/** Shared first step of update/publish/remove: check the user is the author, then load the chapter. */
async function loadOwnChapter(workId: number, number: number, userId: number): Promise<Chapter> {
  await assertAuthor(workId, userId);
  const chapter = await chapters.findByNumber(workId, number);
  if (!chapter) throw notFound('Chapter not found');
  return chapter;
}

export async function update(
  workId: number,
  number: number,
  userId: number,
  changes: UpdateChapterInput,
): Promise<Chapter> {
  const current = await loadOwnChapter(workId, number, userId);

  // Work out the final paid/price state, then check it against the price rule.
  let isPaid = current.isPaid;
  let priceCents = current.priceCents;
  if (changes.isPaid !== undefined) {
    isPaid = changes.isPaid;
    priceCents = isPaid ? (changes.priceCents ?? current.priceCents) : null;
    if (!isPaid && changes.priceCents != null) throw validationError('priceCents', 'A free chapter cannot have a price');
  } else if (changes.priceCents !== undefined) {
    if (!current.isPaid) throw validationError('priceCents', 'This chapter is free: set isPaid to true to give it a price');
    priceCents = changes.priceCents;
  }
  const problem = priceRuleError(isPaid, priceCents);
  if (problem) throw validationError('priceCents', problem);

  return chapters.update(current.id, { title: changes.title, content: changes.content, isPaid, priceCents });
}

export async function publish(workId: number, number: number, userId: number): Promise<Chapter> {
  const current = await loadOwnChapter(workId, number, userId);
  const wasDraft = current.status !== 'published';
  const published = await chapters.publish(current.id);
  // Only the first publication notifies; publishing again changes nothing.
  if (wasDraft) await notifications.createForFollowers(userId, current.id);
  return published;
}

export async function remove(workId: number, number: number, userId: number): Promise<void> {
  const current = await loadOwnChapter(workId, number, userId);
  if (await purchases.existsForChapter(current.id)) {
    throw conflict('This chapter has been purchased and cannot be deleted');
  }
  await chapters.remove(current.id);
}

