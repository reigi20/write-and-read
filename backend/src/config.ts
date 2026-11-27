/**
 * FILE: config.ts - the ONLY place that reads environment variables.
 * Everything else imports `config`, so a missing or wrong setting fails here, once, at start-up,
 * and secrets never get scattered around the code.
 */
import 'dotenv/config';

const env = process.env.NODE_ENV ?? 'development';
const isProd = env === 'production';

// The JWT secret signs every login token. In production it MUST come from the environment;
// in development a fixed fallback keeps things easy. Anyone who knows the secret can forge logins.
function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (isProd) throw new Error('JWT_SECRET must be set in production');
  return 'dev-only-secret-change-me';
}

export const config = {
  env,
  isProd,
  isTest: env === 'test',
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/write_and_read',
  jwtSecret: jwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h', // a stolen token stops working after this time
  // bcrypt cost: each +1 doubles the time to hash a password (slower for attackers, and for us).
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 10),
  // Comma-separated list of frontend addresses allowed by CORS.
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  // Apply pending SQL migrations when the server starts (handy on free hosting with no release step).
  runMigrations: (process.env.RUN_MIGRATIONS ?? (env === 'test' ? 'false' : 'true')) === 'true',
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY ?? '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173'
  },
};
