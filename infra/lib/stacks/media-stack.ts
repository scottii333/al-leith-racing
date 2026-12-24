import { CfnOutput, Duration, RemovalPolicy } from 'aws-cdk-lib';
import {
  BlockPublicAccess,
  Bucket,
  BucketEncryption,
  ObjectOwnership,
} from 'aws-cdk-lib/aws-s3';
import type { Construct } from 'constructs';
import { suppress } from '../aspects/security-checks.js';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

// One place for the name, so the server's permissions can name the bucket exactly without reading it from another stack.
export const mediaBucketName = (place: string, account: string) =>
  `alr-${place}-media-${account}`;

export const OLD_COPY_DAYS = 14;

// Same shape as the hand-made development bucket (mobile/docs/aws-setup.md, section "S3"), plus versioning and access logs.
export class MediaStack extends AlrStack {
  readonly bucket: Bucket;
  readonly logsBucket: Bucket;

  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'media', props);
    const { name, account, keepDataOnDelete } = this.config;
    const removalPolicy = keepDataOnDelete
      ? RemovalPolicy.RETAIN
      : RemovalPolicy.DESTROY;
    const locked = {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      minimumTLSVersion: 1.2,
      objectOwnership: ObjectOwnership.BUCKET_OWNER_ENFORCED,
      removalPolicy,
    };
    const abortHalfSentUploads = {
      id: 'abort-incomplete-uploads',
      abortIncompleteMultipartUploadAfter: Duration.days(1),
    };

    this.logsBucket = new Bucket(this, 'AccessLogs', {
      ...locked,
      bucketName: `alr-${name}-media-logs-${account}`,
      lifecycleRules: [
        abortHalfSentUploads,
        { id: 'expire-logs', expiration: Duration.days(90) },
      ],
    });
    suppress(this.logsBucket, {
      id: 'AwsSolutions-S1',
      reason:
        'This bucket is the place the access logs go; logging it again would only loop.',
    });

    this.bucket = new Bucket(this, 'Media', {
      ...locked,
      bucketName: mediaBucketName(name, account),
      versioned: keepDataOnDelete,
      serverAccessLogsBucket: this.logsBucket,
      serverAccessLogsPrefix: 'media/',
      lifecycleRules: [
        abortHalfSentUploads,
        // Only matters with versioning: the copy S3 keeps of a deleted file goes 14 days later. With the 14 days before the clean-up that stays inside the 30 days we promise (decision 0122).
        {
          id: 'expire-old-versions',
          noncurrentVersionExpiration: Duration.days(OLD_COPY_DAYS),
        },
        // What is left of a file whose last copy is gone is only its name, which holds the member's id.
        { id: 'expire-empty-names', expiredObjectDeleteMarker: true },
      ],
    });

    new CfnOutput(this, 'MediaBucketName', { value: this.bucket.bucketName });
    new CfnOutput(this, 'MediaBucketArn', { value: this.bucket.bucketArn });
  }
}
