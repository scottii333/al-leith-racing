import { CfnOutput, Duration, Stack } from 'aws-cdk-lib';
import {
  CfnOIDCProvider,
  FederatedPrincipal,
  PolicyDocument,
  PolicyStatement,
  Role,
} from 'aws-cdk-lib/aws-iam';
import type { Construct } from 'constructs';
import { deployNames, GITHUB, githubSubject } from '../config/deploy-names.js';
import { suppress } from '../aspects/security-checks.js';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

const ISSUER = 'token.actions.githubusercontent.com';

// GitHub Actions gets one short-lived role per place and nothing else: it can send the server image, run the migrate task and move the service to it. Changing AWS itself (cdk deploy) stays with the owner, so no role here can create or delete infrastructure.
export class PipelineStack extends AlrStack {
  public readonly deployRole: Role;

  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'pipeline', props);
    const { config } = this;
    const names = deployNames(config);
    const { account, region } = Stack.of(this);

    const provider = new CfnOIDCProvider(this, 'GitHubProvider', {
      url: `https://${ISSUER}`,
      clientIdList: ['sts.amazonaws.com'],
    });

    // Only a run of the one deploy workflow, on main, of this exact repository, inside this place's GitHub Environment.
    this.deployRole = new Role(this, 'DeployRole', {
      roleName: names.roleName,
      description: `GitHub Actions deploys the server to ${config.name}`,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new FederatedPrincipal(
        provider.attrArn,
        {
          StringEquals: {
            [`${ISSUER}:aud`]: 'sts.amazonaws.com',
            [`${ISSUER}:sub`]: githubSubject(names.githubEnvironment),
            [`${ISSUER}:repository_id`]: GITHUB.repositoryId,
            [`${ISSUER}:job_workflow_ref`]: `${GITHUB.repository}/${GITHUB.deployWorkflow}@${GITHUB.branch}`,
          },
        },
        'sts:AssumeRoleWithWebIdentity',
      ),
      inlinePolicies: {
        deploy: new PolicyDocument({
          statements: this.deployStatements(names, account, region),
        }),
      },
    });

    suppress(this.deployRole, {
      id: 'AwsSolutions-IAM5',
      reason:
        'Each wildcard is a name prefix of this place or an AWS call that cannot be limited to one resource (login token, task definition registration); the reasons are in decision 0098.',
    });

    new CfnOutput(this, 'DeployRoleArn', { value: this.deployRole.roleArn });
  }

  private deployStatements(
    names: ReturnType<typeof deployNames>,
    account: string,
    region: string,
  ): PolicyStatement[] {
    const ecr = `arn:aws:ecr:${region}:${account}:repository/${names.repository}`;
    const cluster = `arn:aws:ecs:${region}:${account}:cluster/${names.cluster}`;
    const service = `arn:aws:ecs:${region}:${account}:service/${names.cluster}/${names.service}`;
    const statements = [
      // AWS offers no narrower target for the login token.
      new PolicyStatement({
        sid: 'EcrLogin',
        actions: ['ecr:GetAuthorizationToken'],
        resources: ['*'],
      }),
      // BatchGetImage is the read that "docker push" does at the end to see whether the image is already there; it stays on our own repository.
      new PolicyStatement({
        sid: 'EcrPushToOurRepositoryOnly',
        actions: [
          'ecr:BatchGetImage',
          'ecr:BatchCheckLayerAvailability',
          'ecr:InitiateLayerUpload',
          'ecr:UploadLayerPart',
          'ecr:CompleteLayerUpload',
          'ecr:PutImage',
          'ecr:DescribeImages',
        ],
        resources: [ecr],
      }),
      // AWS cannot limit these two to one family; they only read or add a numbered copy of a definition.
      new PolicyStatement({
        sid: 'TaskDefinitionReadAndNewCopy',
        actions: ['ecs:DescribeTaskDefinition', 'ecs:RegisterTaskDefinition'],
        resources: ['*'],
      }),
      new PolicyStatement({
        sid: 'ServiceOfThisPlaceOnly',
        actions: ['ecs:DescribeServices', 'ecs:UpdateService'],
        resources: [service],
      }),
      new PolicyStatement({
        // Only the migrate family can be run one-off; the running server's own definition cannot (decision 0101).
        sid: 'MigrateTaskOfThisPlaceOnly',
        actions: ['ecs:RunTask'],
        resources: [
          `arn:aws:ecs:${region}:${account}:task-definition/${names.migrateFamily}:*`,
        ],
        conditions: { ArnEquals: { 'ecs:cluster': cluster } },
      }),
      new PolicyStatement({
        sid: 'WatchTasksOfThisPlace',
        actions: ['ecs:DescribeTasks'],
        resources: [`arn:aws:ecs:${region}:${account}:task/${names.cluster}/*`],
      }),
      // Handing the server's and the migrate task's roles (all named alr-<place>-api-...) to ECS is the only IAM power, and only to ECS tasks.
      new PolicyStatement({
        sid: 'HandServerRolesToEcsOnly',
        actions: ['iam:PassRole'],
        resources: [`arn:aws:iam::${account}:role/${names.taskRolePrefix}*`],
        conditions: {
          StringEquals: { 'iam:PassedToService': 'ecs-tasks.amazonaws.com' },
        },
      }),
    ];

    // A copy of the live database before every migration: only where the data is real.
    if (this.config.keepDataOnDelete) {
      statements.push(
        new PolicyStatement({
          sid: 'SnapshotBeforeMigration',
          actions: ['rds:CreateDBSnapshot'],
          resources: [
            `arn:aws:rds:${region}:${account}:db:${names.database}`,
            `arn:aws:rds:${region}:${account}:snapshot:${names.snapshotPrefix}*`,
          ],
        }),
        // The database copies its tags to each copy, and AWS asks for this permission too when it does; it holds for our own copies only.
        new PolicyStatement({
          sid: 'TagSnapshotBeforeMigration',
          actions: ['rds:AddTagsToResource'],
          resources: [
            `arn:aws:rds:${region}:${account}:snapshot:${names.snapshotPrefix}*`,
          ],
        }),
        // Waiting for a new copy is checked against the copy, and listing one database's copies against the database.
        new PolicyStatement({
          sid: 'WatchSnapshots',
          actions: ['rds:DescribeDBSnapshots'],
          resources: [
            `arn:aws:rds:${region}:${account}:db:${names.database}`,
            `arn:aws:rds:${region}:${account}:snapshot:${names.snapshotPrefix}*`,
          ],
        }),
        // Backups are kept 14 days, so the deploy removes its own old copies; the name limit keeps it away from every other copy.
        new PolicyStatement({
          sid: 'DeleteOldSnapshots',
          actions: ['rds:DeleteDBSnapshot'],
          resources: [
            `arn:aws:rds:${region}:${account}:snapshot:${names.snapshotPrefix}*`,
          ],
        }),
      );
    }
    return statements;
  }
}
