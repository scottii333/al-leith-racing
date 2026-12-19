/** How a trainer can say they feel about an update; the screen translates each one. */
export const FEELINGS = [
  'happy',
  'excited',
  'proud',
  'thankful',
  'hopeful',
  'calm',
  'worried',
  'sad',
] as const;
export type Feeling = (typeof FEELINGS)[number];

export function isFeeling(value: string): value is Feeling {
  return (FEELINGS as readonly string[]).includes(value);
}
