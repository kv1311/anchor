import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';
import 'dotenv/config';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set in environment variables.");
  }
  
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

// Lazy initialization of db to avoid crashing on import if env is missing
export const getDb = () => {
  const pool = createPool();
  return drizzle(pool, { schema });
};

// Export a proxy so we can still use `db.select()` syntax without crashing on import
export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(target, prop) {
    const actualDb = getDb();
    const val = (actualDb as any)[prop];
    if (typeof val === 'function') {
      return val.bind(actualDb);
    }
    return val;
  }
});
