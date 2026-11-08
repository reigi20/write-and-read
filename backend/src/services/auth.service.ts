/**
 * FILE: services/auth.service.ts
 * LAYER: service = the business rules. Here: password hashing (bcrypt), registration, login and
 * the JSON Web Token (JWT) that proves who a user is on later requests.
 * Services never touch HTTP (no req/res) and never write SQL: they call repositories.
 */
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { config } from '../config.js';
import * as users from '../repositories/user.repository.js';
import type { AuthResult, User } from '../types/domain.js';
import { conflict, notFound, unauthorized } from '../utils/httpError.js';
import { isPgError, UNIQUE_VIOLATION } from '../utils/pgError.js';
import type { LoginInput, RegisterInput } from '../validation/auth.schemas.js';

// Compared against when the email is unknown, so a failed login takes about the same
// time whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', config.bcryptRounds);

/**
 * Creates the login token (JWT). It carries only the user id (`sub`) and an expiry date, and is
 * signed with our secret, so the server can later recognise it without storing sessions.
 */
export function signToken(user: Pick<User, 'id'>): string {
  return jwt.sign({}, config.jwtSecret, {
    subject: String(user.id),
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
}

/** Returns the user id stored in the token, or throws 401. */
export function verifyToken(token: string): number {
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || !payload.sub) throw new Error('Token has no subject');
    return Number(payload.sub);
  } catch {
    throw unauthorized('Invalid or expired token');
  }
}

export async function register({ username, email, password, displayName }: RegisterInput): Promise<AuthResult> {
  // Only the HASH is stored. bcrypt adds a random salt, so equal passwords give different hashes.
  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  try {
    const user = await users.create({
      username,
      email: email.toLowerCase(), // so "Ana@x.com" and "ana@x.com" cannot be two accounts
      passwordHash,
      displayName: displayName ?? username,
    });
    return { user, token: signToken(user) };
  } catch (err) {
    // The database has UNIQUE constraints on username and email; we turn its error into a friendly 409.
    if (isPgError(err) && err.code === UNIQUE_VIOLATION) {
      const field = err.constraint?.includes('username') ? 'username' : 'email';
      throw conflict(`This ${field} is already registered`, { field });
    }
    throw err;
  }
}

export async function login({ email, password }: LoginInput): Promise<AuthResult> {
  const found = await users.findByEmailWithHash(email);
  const passwordMatches = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_HASH);
  // One message for both cases (unknown email / wrong password) so attackers cannot find which emails exist.
  if (!found || !passwordMatches) {
    throw unauthorized('Invalid email or password');
  }
  // Remove the hash before the user object travels anywhere.
  const { passwordHash: _omit, ...user } = found;
  return { user, token: signToken(user) };
}

export async function getProfile(userId: number): Promise<User> {
  const user = await users.findById(userId);
  if (!user) throw notFound('User not found');
  return user;
}
