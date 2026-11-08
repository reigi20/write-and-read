/**
 * FILE: controllers/auth.controller.ts
 * LAYER: controller. A controller only translates HTTP <-> service: it takes the validated input
 * from the request, calls ONE service function and writes the response (status + JSON).
 * No business rules here.
 */
import type { Request, Response } from 'express';
import { validated } from '../middleware/validate.js';
import * as authService from '../services/auth.service.js';
import type { LoginInput, RegisterInput } from '../validation/auth.schemas.js';

export async function register(req: Request, res: Response) {
  const result = await authService.register(validated<RegisterInput>(req));
  res.status(201).json(result);
}

export async function login(req: Request, res: Response) {
  const result = await authService.login(validated<LoginInput>(req));
  res.json(result);
}

export async function me(req: Request, res: Response) {
  const user = await authService.getProfile(req.user!.id); // authenticate guarantees req.user
  res.json({ user });
}
