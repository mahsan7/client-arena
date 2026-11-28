import { clientReply, type ReplyOptions } from "./client";
import type { AgentCtx } from "./common";

/** The Stakeholder is spawned by the Director. It shares the Client's tools but has its own persona and priorities. */
export function stakeholderReply(ctx: AgentCtx, o: Omit<ReplyOptions, "speaker">) {
  return clientReply(ctx, { ...o, speaker: "stakeholder" });
}
