import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.DATABASE_URL ?? "file:./data/app.db";

const globalForDb = globalThis as unknown as { __mangaDb?: ReturnType<typeof drizzle<typeof schema>> };

export const db =
  globalForDb.__mangaDb ??
  drizzle(createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN }), { schema });

if (process.env.NODE_ENV !== "production") globalForDb.__mangaDb = db;

export { schema };
