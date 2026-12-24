/**
 * FILE: services/comment.service.ts - business rules for comments.
 */
import * as chapters from "../repositories/chapter.repository.js";
import * as comments from "../repositories/comment.repository.js";
import { notFound } from "../utils/httpError.js";
import type { Chapter, Comment } from "../types/domain.js";

/** Finds a published chapter. Drafts and missing chapters are a 404 for everybody. */
async function findPublished(workId: number, number: number): Promise<Chapter> {
  const chapter = await chapters.findByNumber(workId, number);
  if (!chapter || chapter.status !== "published")
    throw notFound("Chapter not found");
  return chapter;
}

export async function list(workId: number, number: number): Promise<Comment[]> {
  const chapter = await findPublished(workId, number);
  return comments.listByChapter(chapter.id);
}

export async function add(
  workId: number,
  number: number,
  userId: number,
  content: string,
): Promise<Comment> {
  const chapter = await findPublished(workId, number);
  const id = await comments.create(chapter.id, userId, content);
  return comments.findById(id);
}
