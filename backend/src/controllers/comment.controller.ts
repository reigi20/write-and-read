/** FILE: controllers/comment.controller.ts - HTTP layer for comments. See auth.controller.ts for what a controller does. */
import type { Request, Response } from 'express';
import { validated } from '../middleware/validate.js';
import * as commentService from '../services/comment.service.js';
import type { CreateCommentInput } from '../validation/comment.schemas.js';

const userId = (req: Request) => req.user!.id;
const params = (req: Request) => validated<{ workId: number; number: number }>(req, 'params');

export async function list(req: Request, res: Response) {
    const { workId, number } = params(req);
    res.json({ items: await commentService.list(workId, number) });
}

export async function create(req: Request, res: Response) {
  const { workId, number } = params(req);
  const { content } = validated<CreateCommentInput>(req);
  const comment = await commentService.add(workId, number, userId(req), content);
  res.status(201).json({ comment });
}