/** What the game may keep on the phone: its settings, best time and number of races. */
export type GameMemory = Record<string, unknown>;

export type GameMessage =
  { type: 'ready' } | { type: 'close' } | { type: 'save'; saved: GameMemory };

/** Far more than the game needs, so a fault in it can never fill the phone. */
export const MEMORY_LIMIT = 2000;

function isMemory(value: unknown): value is GameMemory {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads the saved text, or nothing when it is missing, damaged or too long. */
export function readMemory(text: string | null | undefined): GameMemory {
  if (!text || text.length > MEMORY_LIMIT) return {};
  try {
    const value: unknown = JSON.parse(text);
    return isMemory(value) ? value : {};
  } catch {
    return {};
  }
}

/** Reads one message from the game's page. Anything the app does not know is left alone. */
export function readMessage(data: string): GameMessage | undefined {
  let message: unknown;
  try {
    message = JSON.parse(data);
  } catch {
    return undefined;
  }
  if (!isMemory(message)) return undefined;
  if (message.type === 'ready' || message.type === 'close') return { type: message.type };
  if (message.type === 'save' && isMemory(message.saved)) {
    return { type: 'save', saved: message.saved };
  }
  return undefined;
}
