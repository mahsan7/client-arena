import { FileStore } from "./file";
import { PostgresStore } from "./postgres";
import type { SessionStore } from "./types";

let store: SessionStore | null = null;

/** Postgres if DATABASE_URL is set, otherwise JSON files. Nothing else in the app knows which. */
export function getStore(): SessionStore {
  store ??= process.env.DATABASE_URL ? new PostgresStore() : new FileStore();
  return store;
}

export type { SessionStore, SessionSummary } from "./types";
