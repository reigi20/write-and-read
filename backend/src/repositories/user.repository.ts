/**
 * FILE: repositories/user.repository.ts
 * LAYER: repository = the ONLY place that writes SQL for a table. It converts database rows
 * (snake_case, like display_name) into the objects the rest of the code uses (camelCase, displayName).
 */

import { query } from "../db/pool.js";
import type { User } from "../types/domain.js";
import { buildSet } from "../utils/sql.js";

/** A row of the users table, as PostgreSQL returns it (snake_case). */
interface UserRow {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  created_at: Date;
}

const toUser = (row: UserRow): User => ({
  id: row.id,
  username: row.username,
  email: row.email,
  displayName: row.display_name,
  bio: row.bio,
  avatarUrl: row.avatar_url,
  createdAt: row.created_at,
});

/** Includes passwordHash: only for the login check, never send it to the client. */
export async function findByEmailWithHash(
  email: string,
): Promise<(User & { passwordHash: string }) | null> {
  const { rows } = await query<UserRow>(
    "SELECT * FROM users WHERE lower(email) = lower($1)",
    [email],
  );
  const row = rows[0];
  return row ? { ...toUser(row), passwordHash: row.password_hash } : null;
}

export async function findById(id: number): Promise<User | null> {
  const { rows } = await query<UserRow>("SELECT * FROM users WHERE id = $1", [
    id,
  ]);
  return rows[0] ? toUser(rows[0]) : null;
}

export interface NewUser {
  username: string;
  email: string;
  passwordHash: string;
  displayName: string;
}

export async function create({
  username,
  email,
  passwordHash,
  displayName,
}: NewUser): Promise<User> {
  const { rows } = await query<UserRow>(
    `INSERT INTO users (username, email, password_hash, display_name)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [username, email, passwordHash, displayName],
  );
  return toUser(rows[0]!);
}

export async function findByUsername(username: string): Promise<User | null> {
  const { rows } = await query<UserRow>(
    "SELECT * FROM users WHERE lower(username) = lower($1)",
    [username],
  );
  return rows[0] ? toUser(rows[0]) : null;
}

export async function addFollow(
  followerId: number,
  followedId: number,
): Promise<void> {
  await query(
    `INSERT INTO follows (follower_id, followed_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [followerId, followedId],
  );
}

export async function removeFollow(
  followerId: number,
  followedId: number,
): Promise<void> {
  await query(
    `DELETE FROM follows WHERE follower_id = $1 AND followed_id = $2`,
    [followerId, followedId],
  );
}

export async function followStatus(
  followerId: number,
  followedId: number,
): Promise<{ followerCount: number; following: boolean }> {
  const { rows } = await query<{ follower_count: number; following: boolean }>(
    `SELECT count(*)::int                              AS follower_count,
       COALESCE(bool_or(follower_id = $1), false) AS following
      FROM follows
      WHERE followed_id = $2`,
    [followerId, followedId],
  );
  const row = rows[0]!;
  return { followerCount: row.follower_count, following: row.following };
}

/** Columns a user may change about themselves. The map is the whitelist: nothing else can reach the SQL. */
const EDITABLE_COLUMNS = {
  displayName: "display_name",
  bio: "bio",
  avatarUrl: "avatar_url",
};

export async function updateProfile(
  id: number,
  changes: {
    displayName?: string;
    bio?: string | null;
    avatarUrl?: string | null;
  },
): Promise<User | null> {
  const { parts, values } = buildSet(changes, EDITABLE_COLUMNS);
  const { rows } = await query<UserRow>(
    `UPDATE users SET ${parts.join(", ")} WHERE id = $${values.length + 1} RETURNING *`,
    [...values, id],
  );
  return rows[0] ? toUser(rows[0]) : null;
}
