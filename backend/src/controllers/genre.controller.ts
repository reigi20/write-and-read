/** FILE: controllers/genre.controller.ts - returns the list of genres for the filters and the "new work" form. */
import type { Request, Response } from 'express';
import * as genres from '../repositories/genre.repository.js';

export async function list(_req: Request, res: Response) {
  res.json({ items: await genres.listAll() });
}
