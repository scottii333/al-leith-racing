/**
 * A fresh random id (version 4) for one send. Our server uses it to know that a send repeated after a
 * timeout is the same send, so the post is saved once; it is not a secret.
 */
export function newClientId(): string {
  const bytes = new Uint8Array(16);
  const random = globalThis.crypto?.getRandomValues?.bind(globalThis.crypto);
  if (random) random(bytes);
  else bytes.forEach((_, at) => (bytes[at] = Math.floor(Math.random() * 256)));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
