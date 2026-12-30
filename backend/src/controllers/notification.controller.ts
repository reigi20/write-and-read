/** FILE: controllers/notification.controller.ts - HTTP layer for notifications. */
import type { Request, Response } from 'express';
import { validated } from '../middleware/validate.js';
import * as notificationService from '../services/notification.service.js';

const userId = (req: Request) => req.user!.id;

export async function list(req: Request, res: Response) {
  res.json(await notificationService.list(userId(req)));
}

export async function markRead(req: Request, res: Response) {
  await notificationService.markRead(userId(req), validated<{ id: number }>(req, 'params').id);
  res.status(204).end();
}

export async function markAllRead(req: Request, res: Response) {
  await notificationService.markAllRead(userId(req));
  res.status(204).end();
}