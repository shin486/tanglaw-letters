import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  var __tanglawPgPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Set DATABASE_URL in your environment variables."
    );
  }

  const requiresSsl =
    connectionString.includes("sslmode=require") ||
    connectionString.includes("neon.tech");

  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    ssl: requiresSsl ? { rejectUnauthorized: false } : undefined,
  });
}

export function getPgPool(): Pool {
  if (!globalThis.__tanglawPgPool) {
    globalThis.__tanglawPgPool = createPool();
  }
  return globalThis.__tanglawPgPool;
}

export function getDb(): NodePgDatabase<typeof schema> {
  return drizzle(getPgPool(), { schema });
}
