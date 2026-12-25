// The three places the system runs. Real account numbers are never written here: they come in at run time.
export const ENVIRONMENT_NAMES = [
  'development',
  'preview',
  'production',
] as const;

export type EnvironmentName = (typeof ENVIRONMENT_NAMES)[number];

// What differs between the places, apart from where they are. Plan: mobile/docs/decisions/0035-aws-only.md.
export interface EnvironmentSettings {
  /** Starting region when none is given. All three places run in Stockholm (decisions 0054, 0104, 0115). */
  defaultRegion: string;
  /** A second copy of the database in another zone, for a failure of one data centre. */
  databaseMultiZone: boolean;
  /** Size of the database server (AWS "t4g" family): the main cost lever. */
  databaseSize: 'micro' | 'small' | 'medium';
  /** Disk size in GB at the start, and the most it may grow to by itself. */
  databaseStorageGb: { start: number; max: number };
  /** Days of automatic backups kept (point-in-time restore inside this window). */
  databaseBackupDays: number;
  /** A stopped or deleted stack keeps its database and files instead of losing them. */
  keepDataOnDelete: boolean;
  /** Size of one server copy: Fargate CPU units (256 = a quarter of a core) and memory in MiB. */
  serverCpu: 256 | 512 | 1024;
  serverMemoryMiB: 512 | 1024 | 2048;
  /** How many server copies run: the fewest (always on) and the most (when busy). */
  serverTasks: { min: number; max: number };
  /** The most calls a second API Gateway passes on (and a short burst above it), for everyone together. The server also limits each person. */
  gatewayThrottle: {
    ratePerSecond: number;
    burst: number;
    /** Own cap for the addresses open without sign-in that people really use (the public content, a phone registering or being forgotten). */
    publicPerSecond: number;
    publicBurst: number;
  };
  /** True: the nightly clean-up deletes what nobody needs any more. False: it only reports (decision 0122). */
  cleanUpDeletes: boolean;
  /** Days the server logs are kept. */
  logRetentionDays: number;
  /** The address the phone app calls. Our own domain, never an AWS-made one. */
  apiDomain: string;
}

export const ENVIRONMENT_SETTINGS: Record<
  EnvironmentName,
  EnvironmentSettings
> = {
  development: {
    defaultRegion: 'eu-north-1',
    databaseMultiZone: false,
    databaseSize: 'micro',
    databaseStorageGb: { start: 20, max: 100 },
    databaseBackupDays: 1,
    keepDataOnDelete: false,
    serverCpu: 256,
    serverMemoryMiB: 512,
    serverTasks: { min: 1, max: 2 },
    gatewayThrottle: {
      ratePerSecond: 20,
      burst: 40,
      publicPerSecond: 5,
      publicBurst: 10,
    },
    cleanUpDeletes: false,
    logRetentionDays: 14,
    apiDomain: 'api-dev.al-leithracing.com',
  },
  preview: {
    defaultRegion: 'eu-north-1',
    databaseMultiZone: false,
    databaseSize: 'micro',
    databaseStorageGb: { start: 20, max: 100 },
    databaseBackupDays: 1,
    keepDataOnDelete: false,
    serverCpu: 256,
    serverMemoryMiB: 512,
    serverTasks: { min: 1, max: 2 },
    gatewayThrottle: {
      ratePerSecond: 20,
      burst: 40,
      publicPerSecond: 5,
      publicBurst: 10,
    },
    cleanUpDeletes: false,
    logRetentionDays: 30,
    apiDomain: 'api-preview.al-leithracing.com',
  },
  production: {
    defaultRegion: 'eu-north-1',
    // Starts as small as is safe for about 50 people. A disk can grow later but never shrink (decision 0121).
    databaseMultiZone: false,
    databaseSize: 'micro',
    databaseStorageGb: { start: 20, max: 100 },
    databaseBackupDays: 14,
    keepDataOnDelete: true,
    serverCpu: 256,
    serverMemoryMiB: 512,
    serverTasks: { min: 1, max: 2 },
    gatewayThrottle: {
      ratePerSecond: 50,
      burst: 100,
      publicPerSecond: 20,
      publicBurst: 40,
    },
    // On, because the privacy policy promises that a removed file is gone within 30 days (owner, 2026-12-26).
    cleanUpDeletes: true,
    logRetentionDays: 90,
    apiDomain: 'api.al-leithracing.com',
  },
};
