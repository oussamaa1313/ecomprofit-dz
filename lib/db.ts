
import { Pool } from 'pg';

const globalForPg = globalThis as unknown as {
  pool?: Pool;
  schemaPromise?: Promise<void>;
};

export const pool =
  globalForPg.pool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL?.includes('railway.internal')
      ? false
      : { rejectUnauthorized: false },
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPg.pool = pool;
}

export async function ensureSchema() {
  if (!globalForPg.schemaPromise) {
    globalForPg.schemaPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS customers (
          id BIGSERIAL PRIMARY KEY,
          firstname TEXT NOT NULL,
          lastname TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT NOT NULL,
          address TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS payment_orders (
          id BIGSERIAL PRIMARY KEY,
          customer_id BIGINT NOT NULL REFERENCES customers(id),
          invoice_id TEXT UNIQUE NOT NULL,
          amount INTEGER NOT NULL CHECK (amount = 500),
          status TEXT NOT NULL DEFAULT 'pending',
          checkout_token_hash TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          paid_at TIMESTAMPTZ
        );

        ALTER TABLE payment_orders
        ADD COLUMN IF NOT EXISTS checkout_token_hash TEXT;

        CREATE TABLE IF NOT EXISTS entitlements (
          id BIGSERIAL PRIMARY KEY,
          customer_id BIGINT NOT NULL UNIQUE REFERENCES customers(id),
          access_token_hash TEXT UNIQUE NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch(error => {
      globalForPg.schemaPromise = undefined;
      throw error;
    });
  }

  await globalForPg.schemaPromise;
}
