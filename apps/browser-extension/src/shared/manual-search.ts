import type { ManualSearchPlan } from "./types";

export function cleanManualSearchPlan(
  input: Pick<ManualSearchPlan, "name" | "tags" | "location" | "remoteOnly">,
  id: string = crypto.randomUUID(),
  createdAt: string = new Date().toISOString()
): ManualSearchPlan {
  const name = input.name.trim().replace(/\s+/g, " ").slice(0, 80);
  const tags = input.tags.trim().replace(/\s+/g, " ").slice(0, 240);
  const location = input.location.trim().replace(/\s+/g, " ").slice(0, 120);
  if (!name) throw new Error("Give the search plan a name.");
  if (!tags) throw new Error("Add at least one search tag or title.");
  return { id, name, tags, location, remoteOnly: input.remoteOnly, createdAt };
}

export function formatSearchPlan(plan: ManualSearchPlan): string {
  const parts = [plan.tags];
  if (plan.location) parts.push(plan.location);
  if (plan.remoteOnly) parts.push("remote");
  return parts.join(" | ");
}
