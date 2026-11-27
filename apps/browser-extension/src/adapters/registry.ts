import type { DiscoveryAdapter, EnabledSourceId } from "../core/types";
import { arbeitnowAdapter } from "./arbeitnow";
import { ashbyAdapter } from "./ashby";
import { greenhouseAdapter } from "./greenhouse";
import { jobicyAdapter } from "./jobicy";
import { leverAdapter } from "./lever";
import { remoteOkAdapter } from "./remote-ok";
import { remotiveAdapter } from "./remotive";

const ADAPTERS: Record<EnabledSourceId, DiscoveryAdapter> = {
  jobicy: jobicyAdapter,
  "remote-ok": remoteOkAdapter,
  remotive: remotiveAdapter,
  arbeitnow: arbeitnowAdapter,
  greenhouse: greenhouseAdapter,
  lever: leverAdapter,
  ashby: ashbyAdapter
};

export function getAdapter(sourceId: EnabledSourceId): DiscoveryAdapter {
  const adapter = ADAPTERS[sourceId];
  if (!adapter) throw new Error("Source adapter is unavailable.");
  return adapter;
}

export const REGISTERED_ADAPTERS = Object.values(ADAPTERS);
