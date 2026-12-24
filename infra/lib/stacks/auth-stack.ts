import { readFileSync } from 'node:fs';
import { CfnOutput, Duration, RemovalPolicy } from 'aws-cdk-lib';
import {
  AccountRecovery,
  ClientAttributes,
  FeaturePlan,
  Mfa,
  UserPool,
  UserPoolClient,
  VerificationEmailStyle,
} from 'aws-cdk-lib/aws-cognito';
import type { Construct } from 'constructs';
import { suppress } from '../aspects/security-checks.js';
import { AlrStack, type AlrStackProps } from './alr-stack.js';

// The two emails live in mobile/docs/emails so the design and the console copy stay one file.
function emailTemplate(name: string): string {
  return readFileSync(
    new URL(`../../../mobile/docs/emails/${name}`, import.meta.url),
    'utf8',
  );
}

// Same settings as the hand-made development pool: mobile/docs/aws-setup.md, section "Cognito".
export class AuthStack extends AlrStack {
  readonly userPool: UserPool;
  readonly userPoolClient: UserPoolClient;

  constructor(scope: Construct, props: AlrStackProps) {
    super(scope, 'auth', props);
    const { name, keepDataOnDelete } = this.config;

    this.userPool = new UserPool(this, 'UserPool', {
      userPoolName: `alr-${name}-members`,
      featurePlan: FeaturePlan.ESSENTIALS,
      signInAliases: { email: true },
      signInCaseSensitive: false,
      autoVerify: { email: true },
      selfSignUpEnabled: false,
      signInPolicy: { allowedFirstAuthFactors: { password: true } },
      passwordPolicy: {
        minLength: 12,
        requireLowercase: false,
        requireUppercase: false,
        requireDigits: false,
        requireSymbols: false,
        tempPasswordValidity: Duration.days(7),
      },
      mfa: Mfa.OFF,
      accountRecovery: AccountRecovery.EMAIL_ONLY,
      userInvitation: {
        emailSubject: 'Your invitation to Al Leith Racing',
        emailBody: emailTemplate('cognito-invite.html'),
        smsMessage:
          'Your username is {username} and temporary password is {####}.',
      },
      userVerification: {
        emailStyle: VerificationEmailStyle.CODE,
        emailSubject: 'Your Al Leith Racing code',
        emailBody: emailTemplate('cognito-code.html'),
        smsMessage: 'Your verification code is {####}.',
      },
      deletionProtection: keepDataOnDelete,
      removalPolicy: keepDataOnDelete
        ? RemovalPolicy.RETAIN
        : RemovalPolicy.DESTROY,
    });

    this.userPoolClient = this.userPool.addClient('MobileClient', {
      userPoolClientName: `al-leith-racing-mobile-${name}`,
      generateSecret: false,
      authFlows: { userSrp: true },
      preventUserExistenceErrors: true,
      enableTokenRevocation: true,
      accessTokenValidity: Duration.minutes(15),
      idTokenValidity: Duration.minutes(15),
      refreshTokenValidity: Duration.days(30),
      refreshTokenRotationGracePeriod: Duration.seconds(10),
      disableOAuth: true,
      readAttributes: new ClientAttributes().withStandardAttributes({
        email: true,
      }),
      // An empty list could count as "everything", so the one writable field is the language, which nothing uses.
      writeAttributes: new ClientAttributes().withStandardAttributes({
        locale: true,
      }),
    });

    suppress(this.userPool, {
      id: 'AwsSolutions-COG1',
      reason:
        'Length of 12 is the rule and forced symbols are not, as NIST SP 800-63B advises (decision 0013).',
    });
    suppress(this.userPool, {
      id: 'AwsSolutions-COG2',
      reason:
        'The second step is Face ID or fingerprint on the phone, not a code (decision 0013).',
    });
    suppress(this.userPool, {
      id: 'AwsSolutions-COG8',
      reason:
        'Advanced security is a paid Plus feature we do not use; sign-in is limited to invited accounts.',
    });

    new CfnOutput(this, 'UserPoolId', { value: this.userPool.userPoolId });
    new CfnOutput(this, 'UserPoolClientId', {
      value: this.userPoolClient.userPoolClientId,
    });
    new CfnOutput(this, 'UserPoolArn', { value: this.userPool.userPoolArn });
  }
}
