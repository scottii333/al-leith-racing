import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { OpenAiTranslator } from './openai-translator.js';
import { NoTranslator, Translator } from './translator.js';

// No endpoint uses this yet; later features import the module and inject Translator.
@Module({
  providers: [
    {
      provide: Translator,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const key = config.get('OPENAI_API_KEY', { infer: true });
        return key
          ? new OpenAiTranslator(key, {
              model: config.get('OPENAI_TRANSLATION_MODEL', { infer: true }),
            })
          : new NoTranslator();
      },
    },
  ],
  exports: [Translator],
})
export class TranslationModule {}
