import { useContent } from '@/lib/content/use-content';

/**
 * Asks for the public content as the app opens, so Sign in, Home and Search already hold the newest
 * words by the time they show. It draws nothing; until the answer comes the app's own copy is used.
 */
export function LoadPublicContent() {
  useContent();
  return null;
}
