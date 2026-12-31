/**
 * FILE: services/user.service.ts - business rules for users: following and unfollowing.
 */
import * as users from "../repositories/user.repository.js";
import { HttpError, notFound } from "../utils/httpError.js";
import * as worksRepo from "../repositories/work.repository.js";
import { PublicProfile, User } from "../types/domain.js";
import { UpdateProfileInput } from '../validation/user.schemas.js'

/** Finds the user to follow/unfollow by username. Throws 404 if there is none. */
async function findTarget(username: string) {
  const target = await users.findByUsername(username);
  if (!target) throw notFound("User not found");
  return target;
}

export async function follow(
  followerId: number,
  username: string,
): Promise<{ followerCount: number; following: boolean }> {
  const target = await findTarget(username);
  if (target.id === followerId)
    throw new HttpError(400, "VALIDATION_ERROR", "You cannot follow yourself");

  await users.addFollow(followerId, target.id);

  return users.followStatus(followerId, target.id);
}

export async function unfollow(
  followerId: number,
  username: string,
): Promise<{ followerCount: number; following: boolean }> {
  const target = await findTarget(username);

  await users.removeFollow(followerId, target.id);

  return users.followStatus(followerId, target.id);
}

export async function getProfile(
  username: string,
  viewerId?: number,
): Promise<PublicProfile> {
  const target = await findTarget(username);
  const works = await worksRepo.listPublicByAuthor(target.id);
  const status = await users.followStatus(viewerId ?? 0, target.id); //unlogged user
  return {
    user: {
      id: target.id,
      username: target.username,
      displayName: target.displayName,
      bio: target.bio,
      avatarUrl: target.avatarUrl,
      createdAt: target.createdAt,
      followerCount: status.followerCount,
    },
    works,
    following: status.following,
  };
}

export async function updateMe(userId: number, changes: UpdateProfileInput): Promise<User> {
  const user = await users.updateProfile(userId, changes);
  if (!user) throw notFound('User not found');
  return user;
}
