import Storage from 'expo-sqlite/kv-store';

import { type GameMemory, MEMORY_LIMIT, readMemory } from '@/features/game/game-messages';

const KEY = 'game';

/** The best time and settings stay on this phone only; nothing about the game is sent to our server. */
export function loadGameMemory(): GameMemory {
  try {
    return readMemory(Storage.getItemSync(KEY));
  } catch {
    return {};
  }
}

export function saveGameMemory(memory: GameMemory): void {
  const text = JSON.stringify(memory);
  if (text.length > MEMORY_LIMIT) return;
  // The race goes on even when the phone cannot save.
  Storage.setItem(KEY, text).catch(() => undefined);
}
