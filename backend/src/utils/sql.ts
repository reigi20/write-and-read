/**
 * FILE: utils/sql.ts - helper that builds the SET part of a partial UPDATE (PATCH requests).
 * Builds the "col = $n" parts of an UPDATE from the fields the client sent.
 * Column names come ONLY from the fixed `columns` map (never from user input), and values
 * always travel as query parameters, so this cannot be used for SQL injection.
 * A field set to null is written as NULL; a field that is undefined is left alone.
 */
export function buildSet(
  changes: object,
  columns: Record<string, string>,
  firstParam = 1,
): { parts: string[]; values: unknown[] } {
  const parts: string[] = [];
  const values: unknown[] = [];
  const source = changes as Record<string, unknown>;
  // Walk the whitelist (not the request): only known columns can ever end up in the SQL.
  for (const [key, column] of Object.entries(columns)) {
    if (source[key] === undefined) continue;
    values.push(source[key]);
    // e.g. "title = $1", "price_cents = $2": the value itself goes in `values`, not in the SQL text.
    parts.push(`${column} = $${firstParam + values.length - 1}`);
  }
  return { parts, values };
}
