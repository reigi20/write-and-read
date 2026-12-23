/**
 * FILE: services/user.service.ts - business rules for users: following and unfollowing.
 */
import * as users from '../repositories/user.repository.js';
import { HttpError, notFound } from '../utils/httpError.js';


/** Finds the user to follow/unfollow by username. Throws 404 if there is none. */
async function findTarget(username: string) {
  const target = await users.findByUsername(username);
  if (!target) throw notFound('User not found');
  return target;
}

export async function follow(followerId: number, username: string): Promise<{ followerCount: number; following: boolean }> {
  const target = await findTarget(username);
  if(target.id === followerId) throw new HttpError(400, 'VALIDATION_ERROR', 'You cannot follow yourself');

  await users.addFollow(followerId, target.id);

  return users.followStatus(followerId, target.id);
}

export async function unfollow(followerId: number, username: string): Promise<{ followerCount: number; following: boolean }> {
  const target = await findTarget(username);

  await users.removeFollow(followerId, target.id);

  return users.followStatus(followerId, target.id);
}

