import trackers from "../../data/trackers.json";

const TRACKER_SET = new Set(trackers as string[]);

export function detectTrackers(thirdPartyDomains: string[]): string[] {
  return thirdPartyDomains.filter((d) => TRACKER_SET.has(d));
}
