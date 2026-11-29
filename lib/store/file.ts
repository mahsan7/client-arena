import { promises as fs } from "node:fs";
import path from "node:path";
import { SCHEMA_VERSION, type SessionEvent } from "@/lib/session/events";
import type { Mode, Outcome } from "@/lib/types";
import { effectiveStatus, type CompletionSummary, type ListFilter, type NewSession, type SessionStore, type SessionSummary } from "./types";

type StoredMeta = {
  id: string;
  scenarioId: string;
  mode: Mode;
  status: "live" | "completed";
  visitorId?: string;
  model?: string;
  turns: number;
  outcome?: Outcome;
  retainedUsd?: number;
  leakedUsd?: number;
  overallScore?: number;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
};
type StoredFile = { schemaVersion: number; session: StoredMeta; events: SessionEvent[] };

/** JSON files under .data/sessions/<scenarioId>/<sessionId>.json, in the same format as the export file. */
export class FileStore implements SessionStore {
  readonly kind = "file" as const;
  private root = process.env.VERCEL ? "/tmp/.data/sessions" : path.join(process.cwd(), ".data", "sessions");

  private async findPath(sessionId: string): Promise<string | null> {
    if (!/^[\w-]+$/.test(sessionId)) return null;
    try {
      for (const dir of await fs.readdir(this.root)) {
        const p = path.join(this.root, dir, `${sessionId}.json`);
        try {
          await fs.access(p);
          return p;
        } catch {
          /* not here */
        }
      }
    } catch {
      /* no root yet */
    }
    return null;
  }

  private async read(p: string): Promise<StoredFile> {
    return JSON.parse(await fs.readFile(p, "utf8")) as StoredFile;
  }

  private async write(file: StoredFile) {
    const dir = path.join(this.root, file.session.scenarioId.replace(/[^\w-]/g, ""));
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, `${file.session.id}.json`), JSON.stringify(file));
  }

  async create(meta: NewSession) {
    const now = new Date().toISOString();
    await this.write({
      schemaVersion: SCHEMA_VERSION,
      session: { ...meta, status: "live", turns: 0, hidden: false, createdAt: now, updatedAt: now },
      events: [],
    });
  }

  async appendEvents(sessionId: string, events: SessionEvent[]) {
    const p = await this.findPath(sessionId);
    if (!p) throw new Error(`Session ${sessionId} not found`);
    const file = await this.read(p);
    const seen = new Set(file.events.map((e) => e.seq));
    file.events.push(...events.filter((e) => !seen.has(e.seq)));
    file.events.sort((a, b) => a.seq - b.seq);
    file.session.turns = Math.max(file.session.turns, ...events.map((e) => e.turn));
    file.session.updatedAt = new Date().toISOString();
    await this.write(file);
  }

  async complete(sessionId: string, s: CompletionSummary) {
    const p = await this.findPath(sessionId);
    if (!p) return;
    const file = await this.read(p);
    file.session = { ...file.session, ...s, status: "completed", updatedAt: new Date().toISOString() };
    await this.write(file);
  }

  private summarize(m: StoredMeta): SessionSummary {
    return {
      id: m.id,
      scenarioId: m.scenarioId,
      mode: m.mode,
      status: effectiveStatus(m.status, m.updatedAt),
      visitorId: m.visitorId,
      model: m.model,
      turns: m.turns,
      outcome: m.outcome,
      retainedUsd: m.retainedUsd,
      leakedUsd: m.leakedUsd,
      overallScore: m.overallScore,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      durationMs: new Date(m.updatedAt).getTime() - new Date(m.createdAt).getTime(),
    };
  }

  async list(f: ListFilter) {
    const metas: StoredMeta[] = [];
    try {
      for (const dir of await fs.readdir(this.root)) {
        if (f.scenarioId && dir !== f.scenarioId) continue;
        for (const name of await fs.readdir(path.join(this.root, dir))) {
          if (!name.endsWith(".json")) continue;
          try {
            metas.push((await this.read(path.join(this.root, dir, name))).session);
          } catch {
            /* skip corrupt file */
          }
        }
      }
    } catch {
      return { items: [] };
    }
    const items = metas
      .filter((m) => !m.hidden)
      .map((m) => this.summarize(m))
      .filter((s) => (!f.mode || s.mode === f.mode) && (!f.visitorId || s.visitorId === f.visitorId))
      .filter((s) => !f.outcome || (f.outcome === "abandoned" ? s.status === "abandoned" : s.outcome === f.outcome))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const offset = Number(f.cursor ?? 0) || 0;
    const page = items.slice(offset, offset + f.limit);
    return { items: page, next: offset + f.limit < items.length ? String(offset + f.limit) : undefined };
  }

  async get(sessionId: string) {
    const p = await this.findPath(sessionId);
    if (!p) return null;
    const file = await this.read(p);
    if (file.session.hidden) return null;
    return { meta: this.summarize(file.session), events: file.events };
  }

  async hide(sessionId: string) {
    const p = await this.findPath(sessionId);
    if (!p) return;
    const file = await this.read(p);
    file.session.hidden = true;
    await this.write(file);
  }

  async delete(sessionId: string) {
    const p = await this.findPath(sessionId);
    if (p) await fs.unlink(p);
  }
}
