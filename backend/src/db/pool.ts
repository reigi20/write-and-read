/**
 * FILE: db/pool.ts - the connection pool to PostgreSQL.
 * A pool keeps a few connections open and lends them out, which is much faster than opening
 * a new connection per request. Repositories use `query`; multi-step writes use `withTransaction`.
 */
import pg from 'pg';
import { config } from '../config.js';

// PostgreSQL returns BIGINT (OID 20, used by ids and count(*)) as strings.
// Our ids and counts are far below 2^53, so convert them to plain numbers.
pg.types.setTypeParser(20, (value) => Number(value));

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error', err);
});

/** Runs a parameterized query. Pass the row type as T to get typed rows back. */
export const query = <T extends pg.QueryResultRow = pg.QueryResultRow>(text: string, params?: unknown[]) =>
  pool.query<T>(text, params);

/** Runs fn inside one database transaction: everything is saved together, or nothing is. */
export async function withTransaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
