/** FILE: repositories/genre.repository.ts - SQL for the genres lookup table. */
import { query } from '../db/pool.js';
import type { Genre } from '../types/domain.js';

export async function listAll(): Promise<Genre[]> {
  const { rows } = await query<Genre>('SELECT id, name FROM genres ORDER BY name');
  return rows;
}
