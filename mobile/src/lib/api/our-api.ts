import { createApiClient } from '@/lib/api/client';
import { checkPassAgain } from '@/lib/api/lost-pass';
import { askAccountAgain } from '@/lib/api/rules-refusal';
import { passForApi } from '@/lib/auth/cognito';
import { apiUrl } from '@/lib/config';

/** Our API, called with the signed-in person's Cognito pass. One for the whole app. */
export const callApi = createApiClient({
  baseUrl: apiUrl,
  getPass: passForApi,
  onRulesNotAgreed: askAccountAgain,
  onNoPass: checkPassAgain,
});
