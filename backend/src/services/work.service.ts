/**
 * FILE: services/work.service.ts - business rules for works: who may see, edit or delete them.
 * `assertAuthor` is reused by the chapter service for every writing action.
 */
import * as chapters from '../repositories/chapter.repository.js';
import * as purchases from '../repositories/purchase.repository.js';
import * as works from '../repositories/work.repository.js';
import type { MyWork, Paginated, WorkCard, WorkDetail } from '../types/domain.js';
import { conflict, forbidden, HttpError, notFound } from '../utils/httpError.js';
import { FOREIGN_KEY_VIOLATION, isPgError } from '../utils/pgError.js';
import type { CreateWorkInput, ListWorksQuery, UpdateWorkInput } from '../validation/work.schemas.js';
import * as users from '../repositories/user.repository.js';

/** Public catalogue with filters; adds the paging numbers the frontend needs (totalPages). */
export async function search(filters: ListWorksQuery): Promise<Paginated<WorkCard>> {
  const { items, total } = await works.listPublic(filters);
  return {
    items,
    page: filters.page,
    limit: filters.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / filters.limit)),
  };
}

/** Throws 404 if the work does not exist and 403 if the user is not its author. */
export async function assertAuthor(workId: number, userId: number): Promise<void> {
  const info = await works.findVisibility(workId);
  if (!info) throw notFound('Work not found');
  if (info.authorId !== userId) throw forbidden('Only the author can do this');
}

const unknownGenre = () =>
  new HttpError(400, 'VALIDATION_ERROR', 'Invalid request data', [{ field: 'genreId', message: 'Unknown genre' }]);

export async function create(authorId: number, input: CreateWorkInput): Promise<WorkCard> {
  try {
    const id = await works.create(authorId, input);
    return (await works.findCard(id))!;
  } catch (err) {
    if (isPgError(err) && err.code === FOREIGN_KEY_VIOLATION) throw unknownGenre();
    throw err;
  }
}

export const listMine = (authorId: number): Promise<MyWork[]> => works.listByAuthor(authorId);
export const listFromFollowed = (userId: number): Promise<WorkCard[]> => works.listFromFollowed(userId);

/**
 * One work with its chapter list. Visitors only see published chapters, and a work with nothing
 * published yet is invisible to them (404) - the same rule as the public catalogue.
 */
export async function getDetail(workId: number, viewerId?: number): Promise<WorkDetail> {
  const work = await works.findCard(workId);
  if (!work) throw notFound('Work not found');
  const isAuthor = viewerId === work.author.id;
  // chapterCount counts PUBLISHED chapters: a work with none yet is hidden from everyone but its author.
  if (!isAuthor && work.chapterCount === 0) throw notFound('Work not found');
  const likedByMe = viewerId ? (await works.likeStatus(viewerId, workId)).liked : false;
  const followingAuthor =
  viewerId && !isAuthor ? (await users.followStatus(viewerId, work.author.id)).following : false;
  return { work, chapters: await chapters.listByWork(workId, isAuthor) , likedByMe, followingAuthor};
}

/** Edits a work. Only the author may do it, and only the fields that were sent are changed. */
export async function update(workId: number, userId: number, changes: UpdateWorkInput): Promise<WorkCard> {
  await assertAuthor(workId, userId);
  try {
    await works.update(workId, changes);
  } catch (err) {
    if (isPgError(err) && err.code === FOREIGN_KEY_VIOLATION) throw unknownGenre();
    throw err;
  }
  return (await works.findCard(workId))!;
}

export async function remove(workId: number, userId: number): Promise<void> {
  await assertAuthor(workId, userId);
  // Readers paid for these chapters: deleting them would take their purchases away.
  if (await purchases.existsForWork(workId)) {
    throw conflict('This work has purchased chapters and cannot be deleted');
  }
  await works.remove(workId);
}

/** Throws 404 if the work does not exist or is hidden from this user (no published chapter and not the author). */
async function assertVisible(workId: number, userId: number): Promise<void> {
  const info = await works.findVisibility(workId);
  if (!info) throw notFound('Work not found');
  if (!info.hasPublishedChapter && info.authorId !== userId) throw notFound('Work not found');
}

export async function like(workId: number, userId: number): Promise<{ likeCount: number; liked: boolean }> {
  await assertVisible(workId, userId);
  
  await works.addLike(userId, workId);

  return await works.likeStatus(userId, workId);
}

export async function unlike(workId: number, userId: number): Promise<{ likeCount: number; liked: boolean }> {
  await assertVisible(workId, userId);
  
  await works.removeLike(userId, workId);

  return await works.likeStatus(userId, workId);
}