import type { GameMemory } from '@/features/game/game-messages';

/** The best time as the game writes it (`clock` in game/js/hud.js), or nothing before the first finished race. */
export function bestTime({ best }: GameMemory): string | undefined {
  if (typeof best !== 'number' || !Number.isFinite(best) || best <= 0) return undefined;
  const minutes = Math.floor(best / 60);
  return `${minutes}:${(best % 60).toFixed(2).padStart(5, '0')}`;
}
