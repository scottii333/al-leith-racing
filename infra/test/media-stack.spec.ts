import { readFileSync } from 'node:fs';
import { Match } from 'aws-cdk-lib/assertions';
import { OLD_COPY_DAYS } from '../lib/stacks/media-stack.js';
import { templateOf } from './helpers.js';

const template = (place: string) => templateOf(place, 'media');

const bucketNamed = (place: string, name: string) =>
  Object.values(
    template(place).findResources('AWS::S3::Bucket', {
      Properties: { BucketName: name },
    }),
  )[0]!;

describe('media stack: the private photo and video bucket', () => {
  it.each(['development', 'preview', 'production'])(
    'is locked: no public access, encrypted, TLS only in %s',
    (place) => {
      const bucket = bucketNamed(place, `alr-${place}-media-123456789012`);

      expect(bucket.Properties.PublicAccessBlockConfiguration).toEqual({
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      });
      expect(bucket.Properties.BucketEncryption).toEqual({
        ServerSideEncryptionConfiguration: [
          { ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } },
        ],
      });
      expect(bucket.Properties.OwnershipControls).toEqual({
        Rules: [{ ObjectOwnership: 'BucketOwnerEnforced' }],
      });
      expect(bucket.Properties.CorsConfiguration).toBeUndefined();
    },
  );

  it('refuses plain HTTP and old TLS on both buckets', () => {
    const policies = template('preview').findResources('AWS::S3::BucketPolicy');
    const text = JSON.stringify(policies);

    expect(Object.keys(policies)).toHaveLength(2);
    expect(text).toContain('aws:SecureTransport');
    expect(text).toContain('s3:TlsVersion');
  });

  it('cleans up half-sent uploads after one day', () => {
    template('preview').hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'alr-preview-media-123456789012',
      LifecycleConfiguration: {
        Rules: Match.arrayWith([
          Match.objectLike({
            Id: 'abort-incomplete-uploads',
            AbortIncompleteMultipartUpload: { DaysAfterInitiation: 1 },
            Status: 'Enabled',
          }),
        ]),
      },
    });
  });

  it('keeps old file versions and the bucket in production only', () => {
    const prod = bucketNamed('production', 'alr-production-media-123456789012');
    expect(prod.Properties.VersioningConfiguration).toEqual({
      Status: 'Enabled',
    });
    expect(prod.DeletionPolicy).toBe('Retain');

    const preview = bucketNamed('preview', 'alr-preview-media-123456789012');
    expect(preview.Properties.VersioningConfiguration).toBeUndefined();
    expect(preview.DeletionPolicy).toBe('Delete');
  });

  it('drops the old copy of a deleted file after 14 days, inside the promised 30', () => {
    template('production').hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'alr-production-media-123456789012',
      LifecycleConfiguration: {
        Rules: Match.arrayWith([
          Match.objectLike({
            Id: 'expire-old-versions',
            NoncurrentVersionExpiration: { NoncurrentDays: 14 },
          }),
          Match.objectLike({
            Id: 'expire-empty-names',
            ExpiredObjectDeleteMarker: true,
          }),
        ]),
      },
    });
    // The days a removed thing can be brought back, plus the days of the old copy.
    const rules = readFileSync(
      new URL('../../backend/src/cleanup/cleanup.rules.ts', import.meta.url),
      'utf8',
    );
    const bringBack = Number(/BRING_BACK_DAYS = (\d+)/.exec(rules)?.[1]);
    expect(bringBack + OLD_COPY_DAYS).toBeLessThan(30);
  });

  it('writes access logs to its own log bucket that expires after 90 days', () => {
    const t = template('production');

    t.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'alr-production-media-123456789012',
      LoggingConfiguration: Match.objectLike({ LogFilePrefix: 'media/' }),
    });
    t.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'alr-production-media-logs-123456789012',
      LifecycleConfiguration: {
        Rules: Match.arrayWith([
          Match.objectLike({ Id: 'expire-logs', ExpirationInDays: 90 }),
        ]),
      },
    });
  });

  it('has no CloudFront, no access key and no user: files go by signed links', () => {
    const t = template('production');

    t.resourceCountIs('AWS::CloudFront::Distribution', 0);
    t.resourceCountIs('AWS::IAM::User', 0);
    t.resourceCountIs('AWS::IAM::AccessKey', 0);
  });

  it('tags the buckets with the place', () => {
    const bucket = bucketNamed('preview', 'alr-preview-media-123456789012');

    expect(bucket.Properties.Tags).toEqual(
      expect.arrayContaining([
        { Key: 'Environment', Value: 'preview' },
        { Key: 'Project', Value: 'al-leith-racing' },
      ]),
    );
  });

  it('prints the bucket name and ARN for the server', () => {
    const outputs = template('preview').toJSON().Outputs as Record<
      string,
      unknown
    >;

    // CDK adds ExportsOutput* values for the stacks that read these; they are not ours to print.
    const printed = Object.keys(outputs).filter(
      (key) => !key.startsWith('ExportsOutput'),
    );

    expect(printed.sort()).toEqual(['MediaBucketArn', 'MediaBucketName']);
  });
});
