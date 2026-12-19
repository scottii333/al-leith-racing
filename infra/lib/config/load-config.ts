import {
  ENVIRONMENT_NAMES,
  ENVIRONMENT_SETTINGS,
  type EnvironmentName,
  type EnvironmentSettings,
} from './environments.js';

// Where a value may come from: `cdk synth -c env=preview` (context) first, then the shell.
export interface ConfigSources {
  context: (key: string) => unknown;
  env: Record<string, string | undefined>;
}

export interface EnvironmentConfig extends EnvironmentSettings {
  name: EnvironmentName;
  account: string;
  region: string;
}

const ACCOUNT_PATTERN = /^\d{12}$/;
const REGION_PATTERN = /^[a-z]{2}(-[a-z]+)+-\d$/;

function pick(
  sources: ConfigSources,
  contextKey: string,
  envKey: string,
): string | undefined {
  const fromContext = sources.context(contextKey);
  if (typeof fromContext === 'string' && fromContext !== '') return fromContext;
  const fromEnv = sources.env[envKey];
  return fromEnv === undefined || fromEnv === '' ? undefined : fromEnv;
}

function isEnvironmentName(value: string): value is EnvironmentName {
  return (ENVIRONMENT_NAMES as readonly string[]).includes(value);
}

/** Reads and checks the place to build for. Fails with a plain message instead of guessing. */
export function loadConfig(sources: ConfigSources): EnvironmentConfig {
  const name = pick(sources, 'env', 'ALR_ENV');
  if (name === undefined || !isEnvironmentName(name)) {
    throw new Error(
      `Choose where to build: -c env=<${ENVIRONMENT_NAMES.join('|')}> or ALR_ENV (got "${name ?? ''}").`,
    );
  }
  const settings = ENVIRONMENT_SETTINGS[name];

  const account = pick(sources, 'account', 'ALR_ACCOUNT_ID');
  if (account === undefined || !ACCOUNT_PATTERN.test(account)) {
    throw new Error(
      'The AWS account number is missing or is not 12 digits: set ALR_ACCOUNT_ID or -c account=<12 digits>. It is never kept in the repository.',
    );
  }

  const region =
    pick(sources, 'region', 'ALR_REGION') ?? settings.defaultRegion;
  if (!REGION_PATTERN.test(region)) {
    throw new Error(
      `The region "${region}" does not look like an AWS region such as me-central-1.`,
    );
  }

  return { ...settings, name, account, region };
}
