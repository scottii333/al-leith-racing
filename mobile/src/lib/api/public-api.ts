import { createPublicClient } from '@/lib/api/client';
import { apiUrl } from '@/lib/config';

/** Our API's public addresses, called with no pass: what a visitor who is signed out can read. */
export const callPublic = createPublicClient({ baseUrl: apiUrl });
