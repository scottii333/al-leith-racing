import { createPublicClient } from '@/lib/api/client';
import { createVisitorClient } from '@/lib/api/visitor-client';
import { apiUrl } from '@/lib/config';

/** Our API's public addresses, called with no pass: what a visitor who is signed out can read. */
export const callPublic = createPublicClient({ baseUrl: apiUrl });

/** Our API's open write addresses, with no pass: a visitor's phone asking for push messages. */
export const callVisitor = createVisitorClient({ baseUrl: apiUrl });
