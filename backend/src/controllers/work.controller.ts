/** FILE: controllers/work.controller.ts - HTTP layer for works. See auth.controller.ts for what a controller does. */
import type { Request, Response } from 'express';
import { validated } from '../middleware/validate.js';
import * as workService from '../services/work.service.js';
import type { CreateWorkInput, ListWorksQuery, UpdateWorkInput } from '../validation/work.schemas.js';

// req.user is set by `authenticate` on the routes that need a login; optionalAuth may leave it empty.
const userId = (req: Request) => req.user!.id;
const workId = (req: Request) => validated<{ id: number }>(req, 'params').id;

export async function list(req: Request, res: Response) {
  res.json(await workService.search(validated<ListWorksQuery>(req, 'query')));
}

export async function create(req: Request, res: Response) {
  const work = await workService.create(userId(req), validated<CreateWorkInput>(req));
  res.status(201).json({ work });
}

export async function mine(req: Request, res: Response) {
  res.json({ items: await workService.listMine(userId(req)) });
}

export async function following(req: Request, res: Response) {
  res.json({ items: await workService.listFromFollowed(userId(req)) });
}

export async function detail(req: Request, res: Response) {
  res.json(await workService.getDetail(workId(req), req.user?.id));
}

export async function update(req: Request, res: Response) {
  const work = await workService.update(workId(req), userId(req), validated<UpdateWorkInput>(req));
  res.json({ work });
}

export async function remove(req: Request, res: Response) {
  await workService.remove(workId(req), userId(req));
  res.status(204).end();
}

export async function like(req: Request, res: Response) {
  res.json(await workService.like(workId(req), userId(req)));
}

export async function unlike(req: Request, res: Response) {
  res.json(await workService.unlike(workId(req), userId(req)));
}