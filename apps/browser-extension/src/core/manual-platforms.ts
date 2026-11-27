import { MANUAL_PLATFORMS } from "./catalog";

export function getManualPlatform(platformId: string): (typeof MANUAL_PLATFORMS)[number] | undefined {
  return MANUAL_PLATFORMS.find((platform) => platform.id === platformId);
}
