import type { Scenario } from "@/lib/types";
import { freeFeature } from "./free-feature";
import { blackFriday } from "./black-friday";
import { thirtyPercent } from "./thirty-percent";
import { missedDeadline } from "./missed-deadline";
import { openBucket } from "./open-bucket";
import { rogueChatbot } from "./rogue-chatbot";
import { cancelButton } from "./cancel-button";
import { poachingOffer } from "./poaching-offer";
import { overdueInvoice } from "./overdue-invoice";
import { newSheriff } from "./new-sheriff";
import { breakupCall } from "./breakup-call";
import { standupIncident } from "./standup-incident";

export const SCENARIOS: Scenario[] = [
  freeFeature,
  blackFriday,
  thirtyPercent,
  missedDeadline,
  poachingOffer,
  breakupCall,
  overdueInvoice,
  cancelButton,
  newSheriff,
  standupIncident,
  rogueChatbot,
  openBucket,
];

export function getScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

export function allGoals(s: Scenario) {
  return [...s.hidden.primaryGoals, ...s.hidden.secondaryGoals];
}
