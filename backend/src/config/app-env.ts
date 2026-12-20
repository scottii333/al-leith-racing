import { z } from 'zod';

// Which of our three places this server or task belongs to. NODE_ENV only says "deployed or not", and preview and production are both deployed.
export const APP_ENVS = ['development', 'preview', 'production'] as const;
export const appEnvSchema = z.enum(APP_ENVS);
export type AppEnv = z.infer<typeof appEnvSchema>;

// A deployed server must say which place it is (a short-lived development stack on AWS says development), and a computer can only be development, so a computer can never pass for preview or production.
export function checkAppEnv(
  env: { NODE_ENV: string; APP_ENV?: AppEnv },
  context: z.RefinementCtx,
) {
  const deployed = env.NODE_ENV === 'production';
  if (deployed && env.APP_ENV === undefined)
    context.addIssue({
      code: 'custom',
      path: ['APP_ENV'],
      message:
        'a deployed server must set APP_ENV to development, preview or production',
    });
  if (!deployed && env.APP_ENV && env.APP_ENV !== 'development')
    context.addIssue({
      code: 'custom',
      path: ['APP_ENV'],
      message: 'only a deployed server can be preview or production',
    });
}

// Test clips are public stock videos made for testers, so they play everywhere except the live place.
export function sampleClipsPlay(nodeEnv: string, appEnv?: AppEnv) {
  return appEnv ? appEnv !== 'production' : nodeEnv !== 'production';
}
