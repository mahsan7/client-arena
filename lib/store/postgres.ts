import { neon } from "@neondatabase/serverless";
import { SCHEMA_VERSION, type SessionEvent } from "@/lib/session/events";
import type { Mode, Outcome } from "@/lib/types";
import { effectiveStatus, type CompletionSummary, type ListFilter, type NewSession, type SessionStore, type SessionSummary } from "./types";

type Row = {
  id: string;
  scenario_id: string;
  mode: Mode;
  status: string;
  visitor_id: string | null;
  model: string | null;
  turns: number;
  outcome: Outcome | null;
  retained_usd: number | null;
  leaked_usd: number | null;
  overall_score: string | number | null;
  created_at: string | Date;
  updated_at: string | Date;
};

const SCHEMA = [
  `create table if not exists sessions (
    id text primary key, scenario_id text not null, mode text not null, status text not null,
    visitor_id text, model text, schema_version int not null default 1, turns int not null default 0,
    outcome text, retained_usd int, leaked_usd int, overall_score numeric,
    hidden boolean not null default false,
    created_at timestamptz not null default now(), updated_at timestamptz not null default now())`,
  `alter table sessions add column if not exists model text`,
  `create index if not exists sessions_scenario_created on sessions (scenario_id, created_at desc)`,
  `create table if not exists session_events (
    session_id text not null references sessions(id) on delete cascade,
    seq int not null, t_ms int not null, turn int not null, type text not null, data jsonb not null,
    primary key (session_id, seq))`,
];

const iso = (d: string | Date) => (d instanceof Date ? d.toISOString() : new Date(d).toISOString());

function toSummary(r: Row): SessionSummary {
  const createdAt = iso(r.created_at);
  const updatedAt = iso(r.updated_at);
  return {
    id: r.id,
    scenarioId: r.scenario_id,
    mode: r.mode,
    status: effectiveStatus(r.status, updatedAt),
    visitorId: r.visitor_id ?? undefined,
    model: r.model ?? undefined,
    turns: r.turns,
    outcome: r.outcome ?? undefined,
    retainedUsd: r.retained_usd ?? undefined,
    leakedUsd: r.leaked_usd ?? undefined,
    overallScore: r.overall_score == null ? undefined : Number(r.overall_score),
    createdAt,
    updatedAt,
    durationMs: new Date(updatedAt).getTime() - new Date(createdAt).getTime(),
  };
}

export class PostgresStore implements SessionStore {
  readonly kind = "postgres" as const;
  private sql = neon(process.env.DATABASE_URL!);
  private ready: Promise<void> | null = null;

  /** Creates tables on first write in a cold start, so a fresh Neon database works without a manual migration. */
  private ensureSchema() {
    this.ready ??= (async () => {
      for (const stmt of SCHEMA) await this.sql.query(stmt);
    })().catch((err) => {
      this.ready = null;
      throw err;
    });
    return this.ready;
  }

  async create(meta: NewSession) {
    await this.ensureSchema();
    await this.sql.query(
      `insert into sessions (id, scenario_id, mode, status, visitor_id, model, schema_version) values ($1, $2, $3, 'live', $4, $5, $6)`,
      [meta.id, meta.scenarioId, meta.mode, meta.visitorId ?? null, meta.model ?? null, SCHEMA_VERSION],
    );
  }

  /** One multi-row insert per request. */
  async appendEvents(sessionId: string, events: SessionEvent[]) {
    if (!events.length) return;
    await this.ensureSchema();
    const rows = events.map((e) => ({ seq: e.seq, t_ms: Math.round(e.t), turn: e.turn, type: e.type, data: e.data }));
    await this.sql.query(
      `insert into session_events (session_id, seq, t_ms, turn, type, data)
       select $1, x.seq, x.t_ms, x.turn, x.type, x.data
       from jsonb_to_recordset($2::jsonb) as x(seq int, t_ms int, turn int, type text, data jsonb)
       on conflict do nothing`,
      [sessionId, JSON.stringify(rows)],
    );
    await this.sql.query(`update sessions set turns = greatest(turns, $2), updated_at = now() where id = $1`, [
      sessionId,
      Math.max(...events.map((e) => e.turn)),
    ]);
  }

  async complete(sessionId: string, s: CompletionSummary) {
    await this.sql.query(
      `update sessions set status = 'completed', turns = $2, outcome = $3, retained_usd = $4, leaked_usd = $5, overall_score = $6, updated_at = now() where id = $1`,
      [sessionId, s.turns, s.outcome, s.retainedUsd, s.leakedUsd, s.overallScore],
    );
  }

  async list(f: ListFilter) {
    const where = ["hidden = false"];
    const params: unknown[] = [];
    const add = (clause: string, value: unknown) => {
      params.push(value);
      where.push(clause.replace("?", `$${params.length}`));
    };
    if (f.scenarioId) add("scenario_id = ?", f.scenarioId);
    if (f.mode) add("mode = ?", f.mode);
    if (f.visitorId) add("visitor_id = ?", f.visitorId);
    if (f.outcome === "abandoned") where.push(`status = 'live' and updated_at < now() - interval '30 minutes'`);
    else if (f.outcome) add("outcome = ?", f.outcome);
    if (f.cursor) {
      const [ts, id] = Buffer.from(f.cursor, "base64url").toString().split("|");
      params.push(ts, id);
      where.push(`(created_at, id) < ($${params.length - 1}::timestamptz, $${params.length})`);
    }
    params.push(f.limit + 1);
    let rows: Row[];
    try {
      rows = (await this.sql.query(
        `select id, scenario_id, mode, status, visitor_id, model, turns, outcome, retained_usd, leaked_usd, overall_score, created_at, updated_at
         from sessions where ${where.join(" and ")} order by created_at desc, id desc limit $${params.length}`,
        params,
      )) as Row[];
    } catch (err) {
      if (String((err as Error).message).includes("does not exist")) return { items: [] };
      throw err;
    }
    const items = rows.slice(0, f.limit).map(toSummary);
    const last = items[items.length - 1];
    return { items, next: rows.length > f.limit && last ? Buffer.from(`${last.createdAt}|${last.id}`).toString("base64url") : undefined };
  }

  async get(sessionId: string) {
    await this.ensureSchema();
    const rows = (await this.sql.query(
      `select id, scenario_id, mode, status, visitor_id, model, turns, outcome, retained_usd, leaked_usd, overall_score, created_at, updated_at
       from sessions where id = $1 and hidden = false`,
      [sessionId],
    )) as Row[];
    if (!rows[0]) return null;
    const ev = (await this.sql.query(`select seq, t_ms, turn, type, data from session_events where session_id = $1 order by seq`, [sessionId])) as {
      seq: number;
      t_ms: number;
      turn: number;
      type: string;
      data: unknown;
    }[];
    const events = ev.map((e) => ({ seq: e.seq, t: e.t_ms, turn: e.turn, type: e.type, data: e.data }) as SessionEvent);
    return { meta: toSummary(rows[0]), events };
  }

  async hide(sessionId: string) {
    await this.sql.query(`update sessions set hidden = true where id = $1`, [sessionId]);
  }

  /** session_events rows go with it via `on delete cascade`. */
  async delete(sessionId: string) {
    await this.sql.query(`delete from sessions where id = $1`, [sessionId]);
  }
}
