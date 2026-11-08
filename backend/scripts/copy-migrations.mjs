// tsc only compiles .ts files, so the SQL migrations are copied next to the compiled code.
import { cp } from 'node:fs/promises';
await cp('src/db/migrations', 'dist/db/migrations', { recursive: true });
console.log('Copied SQL migrations to dist/db/migrations');
