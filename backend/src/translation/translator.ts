export type TranslationErrorCode =
  | 'not_configured'
  | 'invalid_input'
  | 'input_too_long'
  | 'timeout'
  | 'network'
  | 'rate_limited'
  | 'billing'
  | 'auth'
  | 'provider_unavailable'
  | 'rejected'
  | 'bad_output';

// Fixed words per code: the provider's answer, the key and the request headers never reach a message or a log.
const MESSAGES: Record<TranslationErrorCode, string> = {
  not_configured: 'Translation is not set up on this server',
  invalid_input: 'The text to translate is empty or not text',
  input_too_long: 'The text to translate is too long',
  timeout: 'The translation service took too long',
  network: 'The translation service could not be reached',
  rate_limited: 'The translation service is busy, try again soon',
  billing: 'The translation service account cannot be used right now',
  auth: 'The translation service refused our key',
  provider_unavailable: 'The translation service is down',
  rejected: 'The translation service refused the request',
  bad_output: 'The translation service sent an answer we cannot use',
};

export class TranslationError extends Error {
  constructor(
    readonly code: TranslationErrorCode,
    readonly status?: number,
  ) {
    super(MESSAGES[code]);
    this.name = 'TranslationError';
  }
}

// The translator sits behind this door, so tests swap in their own copy and never reach OpenAI.
export abstract class Translator {
  abstract readonly configured: boolean;
  // One text gives one Arabic text; a list gives a list in the same order.
  abstract translateToArabic(text: string): Promise<string>;
  abstract translateToArabic(texts: string[]): Promise<string[]>;
}

// Used when no key is set, so the server still starts in development and tests.
export class NoTranslator extends Translator {
  readonly configured = false;

  translateToArabic(text: string): Promise<string>;
  translateToArabic(texts: string[]): Promise<string[]>;
  translateToArabic(): Promise<never> {
    return Promise.reject(new TranslationError('not_configured'));
  }
}
