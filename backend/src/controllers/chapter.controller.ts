/** FILE: controllers/chapter.controller.ts - HTTP layer for chapters. See auth.controller.ts for what a controller does. */
import type { Request, Response } from 'express';
import { validated } from '../middleware/validate.js';
import * as chapterService from '../services/chapter.service.js';
import type { CreateChapterInput, UpdateChapterInput } from '../validation/chapter.schemas.js';

const userId = (req: Request) => req.user!.id;
const params = (req: Request) => validated<{ workId: number; number: number }>(req, 'params');
const workId = (req: Request) => validated<{ workId: number }>(req, 'params').workId;

export async function list(req: Request, res: Response) {
  res.json({ items: await chapterService.list(workId(req), req.user?.id) });
}

export async function create(req: Request, res: Response) {
  const chapter = await chapterService.create(workId(req), userId(req), validated<CreateChapterInput>(req));
  res.status(201).json({ chapter });
}

export async function read(req: Request, res: Response) {
  const { workId, number } = params(req);
  res.json(await chapterService.getForReader(workId, number, req.user?.id));
}

export async function update(req: Request, res: Response) {
  const { workId, number } = params(req);
  const chapter = await chapterService.update(workId, number, userId(req), validated<UpdateChapterInput>(req));
  res.json({ chapter });
}

export async function publish(req: Request, res: Response) {
  const { workId, number } = params(req);
  res.json({ chapter: await chapterService.publish(workId, number, userId(req)) });
}

export async function remove(req: Request, res: Response) {
  const { workId, number } = params(req);
  await chapterService.remove(workId, number, userId(req));
  res.status(204).end();
}
