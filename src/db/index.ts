import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import type { Pool as PgPool } from 'pg';
import * as schema from './schema.ts';

const { Pool } = pg;

declare global {
  var _postgresPool: PgPool | undefined;
}

/**
 * Checks whether all required PostgreSQL runtime environment variables are set.
 * Returns true if configured, false otherwise with clear failure explanation.
 */
export const isDatabaseConfigured = (): boolean => {
  const hasHost = !!process.env.SQL_HOST;
  const hasUser = !!process.env.SQL_USER;
  const hasPassword = !!process.env.SQL_PASSWORD;
  const hasDb = !!process.env.SQL_DB_NAME;
  return hasHost && hasUser && hasPassword && hasDb;
};

/**
 * Creates or retrieves the cached PostgreSQL connection pool using the object method.
 * Does not perform eager startup probes; connections are established lazily on-demand.
 */
export const createPool = (): PgPool | null => {
  if (!isDatabaseConfigured()) {
    return null;
  }

  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined,
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL pool client:', err);
    });
  }

  return global._postgresPool;
};

let pool: PgPool | null = createPool();
export let db: ReturnType<typeof drizzle<typeof schema>> = pool
  ? drizzle(pool, { schema })
  : (null as any);

/**
 * Lazily ensures the database pool and Drizzle client are initialized whenever
 * SQL_* environment variables become available at runtime.
 */
export const getDb = (): ReturnType<typeof drizzle<typeof schema>> | null => {
  if (db) return db;
  const activePool = createPool();
  if (!activePool) return null;
  pool = activePool;
  db = drizzle(activePool, { schema });
  return db;
};

export { pool };
export { schema };
