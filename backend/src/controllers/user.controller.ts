/** FILE: controllers/user.controller.ts - HTTP layer for users.  */
import type { Request, Response } from 'express';
import { validated } from '../middleware/validate.js';
import * as userService from '../services/user.service.js';
import type { UpdateProfileInput } from '../validation/user.schemas.js';


const userId = (req: Request) => req.user!.id;
const username = (req: Request) => validated<{ username: string }>(req, 'params').username;

export async function follow(req: Request, res: Response) {
    res.json(await userService.follow(userId(req), username(req)));
} 

export async function unfollow(req: Request, res: Response) {
    res.json(await userService.unfollow(userId(req), username(req)));
} 

export async function profile(req: Request, res: Response) {
  res.json(await userService.getProfile(username(req), req.user?.id));
}

export async function updateMe(req: Request, res: Response) {
  const user = await userService.updateMe(req.user!.id, validated<UpdateProfileInput>(req));
  res.json({ user });
}