// The version of the community rules the app shows (decision 0076). Raising it asks every member to agree again.
export const COMMUNITY_RULES_VERSION = 1;

// Never agreed, or agreed to older rules, means the app must ask before the members' area.
export function mustAcceptRules(
  acceptedVersion: number | null,
  currentVersion: number,
): boolean {
  return acceptedVersion === null || acceptedVersion < currentVersion;
}
