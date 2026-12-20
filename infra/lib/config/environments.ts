// The three places the system runs. Real account numbers are never written here: they come in at run time.
export const ENVIRONMENT_NAMES = [
  'development',
  'preview',
  'production',
] as const;

export type EnvironmentName = (typeof ENVIRONMENT_NAMES)[number];

// What differs between the places, apart from where they are. Plan: mobile/docs/decisions/0035-aws-only.md.
export interface EnvironmentSettings {
  /** Starting region when none is given; the dev account stays in Stockholm until the move (decision 0054). */
  defaultRegion: string;
  /** Production only: CloudFront and the web firewall in front of the API. */
  edgeProtection: boolean;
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
    edgeProtection: false,
    databaseMultiZone: false,
    databaseSize: 'micro',
    databaseStorageGb: { start: 20, max: 100 },
    databaseBackupDays: 1,
    keepDataOnDelete: false,
    logRetentionDays: 14,
    apiDomain: 'api-dev.al-leithracing.com',
  },
  preview: {
    defaultRegion: 'me-central-1',
    edgeProtection: false,
    databaseMultiZone: false,
    databaseSize: 'micro',
    databaseStorageGb: { start: 20, max: 100 },
    databaseBackupDays: 7,
    keepDataOnDelete: false,
    logRetentionDays: 30,
    apiDomain: 'api-preview.al-leithracing.com',
  },
  production: {
    defaultRegion: 'me-central-1',
    edgeProtection: true,
    databaseMultiZone: true,
    databaseSize: 'medium',
    databaseStorageGb: { start: 50, max: 200 },
    databaseBackupDays: 14,
    keepDataOnDelete: true,
    logRetentionDays: 90,
    apiDomain: 'api.al-leithracing.com',
  },
};
