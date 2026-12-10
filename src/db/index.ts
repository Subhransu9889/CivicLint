import "server-only";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

let pool: Pool | undefined;
export function databasePool() {
  if (!process.env.DATABASE_URL) throw new Error("Database is unavailable.");
  return (pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  }));
}
export function database() {
  return drizzle(databasePool());
}
