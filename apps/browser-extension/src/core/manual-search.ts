import { getManualPlatform } from "./manual-platforms";
import type { ManualSearchPlan } from "./types";
import { cleanText } from "./validation";

export function cleanManualSearchPlan(
  input: Pick<ManualSearchPlan, "platformId" | "name" | "tags" | "location" | "remoteOnly">,
  id: string = crypto.randomUUID(),
  createdAt: string = new Date().toISOString()
): ManualSearchPlan {
  const platformId = cleanText(input.platformId, 80);
  if (!getManualPlatform(platformId)) throw new Error("Choose a supported manual platform.");
  const name = cleanText(input.name, 80);
  const tags = cleanText(input.tags, 240);
  const location = cleanText(input.location, 120);
  if (!name) throw new Error("Give the search plan a name.");
  if (!tags) throw new Error("Add at least one search tag or title.");
  return { id, platformId, name, tags, location, remoteOnly: input.remoteOnly, createdAt };
}

export function formatSearchPlan(plan: ManualSearchPlan): string {
  const parts = [plan.tags];
  if (plan.location) parts.push(plan.location);
  if (plan.remoteOnly) parts.push("remote");
  return parts.join(" | ");
}
