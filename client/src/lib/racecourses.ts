import type { CountryCode } from "@/components/home/Flags";

/**
 * The country of each racecourse in the "Where we compete" marquee, in the
 * same order as `marquee.items` in the translation files — so each name gets
 * its flag. Keep the two lists in step when a racecourse is added.
 */
export const MARQUEE_COUNTRIES: readonly CountryCode[] = [
  "uae", // Meydan
  "uae", // Jebel Ali
  "uae", // Abu Dhabi
  "uae", // Al Ain
  "france", // ParisLongchamp
  "uk", // Newbury
  "uk", // Beverley
  "morocco", // Casablanca-Anfa
];

/** Pairs each racecourse name with its flag. */
export function withFlags(names: string[]) {
  return names.map((label, i) => ({ label, country: MARQUEE_COUNTRIES[i] }));
}
