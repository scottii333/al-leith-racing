import { Match } from 'aws-cdk-lib/assertions';
import { readFileSync } from 'node:fs';
import { templateOf } from './helpers.js';

const template = (place: string) => templateOf(place, 'auth');

describe('auth stack: the sign-in pool', () => {
  it.each(['development', 'preview', 'production'])(
    'copies the hand-made pool settings in %s',
    (place) => {
      template(place).hasResourceProperties('AWS::Cognito::UserPool', {
        UsernameAttributes: ['email'],
        UsernameConfiguration: { CaseSensitive: false },
        AutoVerifiedAttributes: ['email'],
        MfaConfiguration: 'OFF',
        UserPoolTier: 'ESSENTIALS',
        AdminCreateUserConfig: Match.objectLike({
          AllowAdminCreateUserOnly: true,
        }),
        Policies: {
          PasswordPolicy: {
            MinimumLength: 12,
            RequireLowercase: false,
            RequireUppercase: false,
            RequireNumbers: false,
            RequireSymbols: false,
            TemporaryPasswordValidityDays: 7,
          },
          SignInPolicy: { AllowedFirstAuthFactors: ['PASSWORD'] },
        },
        AccountRecoverySetting: {
          RecoveryMechanisms: [{ Name: 'verified_email', Priority: 1 }],
        },
      });
    },
  );

  it('uses the Cognito sender and no paid security plan', () => {
    const pool = Object.values(
      template('production').findResources('AWS::Cognito::UserPool'),
    )[0]!.Properties;

    expect(pool.EmailConfiguration).toBeUndefined();
    expect(pool.UserPoolAddOns).toBeUndefined();
    expect(pool.LambdaConfig).toBeUndefined();
  });

  it('sends the two emails exactly as written in the docs', () => {
    const doc = (name: string) =>
      readFileSync(
        new URL(`../../mobile/docs/emails/${name}`, import.meta.url),
        'utf8',
      );

    template('preview').hasResourceProperties('AWS::Cognito::UserPool', {
      AdminCreateUserConfig: {
        AllowAdminCreateUserOnly: true,
        InviteMessageTemplate: Match.objectLike({
          EmailSubject: 'Your invitation to Al Leith Racing',
          EmailMessage: doc('cognito-invite.html'),
        }),
      },
      VerificationMessageTemplate: Match.objectLike({
        DefaultEmailOption: 'CONFIRM_WITH_CODE',
        EmailSubject: 'Your Al Leith Racing code',
        EmailMessage: doc('cognito-code.html'),
      }),
    });
  });

  it('protects and keeps the pool in production only', () => {
    template('production').hasResource('AWS::Cognito::UserPool', {
      Properties: { DeletionProtection: 'ACTIVE' },
      DeletionPolicy: 'Retain',
      UpdateReplacePolicy: 'Retain',
    });
    for (const place of ['preview', 'development']) {
      const [pool] = Object.values(
        template(place).findResources('AWS::Cognito::UserPool'),
      );
      expect(pool!.Properties.DeletionProtection).toBe('INACTIVE');
      expect(pool!.DeletionPolicy).toBe('Delete');
    }
  });

  it('tags the pool with the place', () => {
    template('preview').hasResourceProperties('AWS::Cognito::UserPool', {
      UserPoolTags: {
        Project: 'al-leith-racing',
        Environment: 'preview',
        ManagedBy: 'cdk',
      },
    });
  });

  it('has no groups, self sign-up or hosted login page', () => {
    const t = template('production');

    t.resourceCountIs('AWS::Cognito::UserPoolGroup', 0);
    t.resourceCountIs('AWS::Cognito::UserPoolDomain', 0);
  });
});

describe('auth stack: the phone app client', () => {
  it.each(['development', 'preview', 'production'])(
    'allows only SRP sign-in, no secret, short passes in %s',
    (place) => {
      template(place).hasResourceProperties('AWS::Cognito::UserPoolClient', {
        ClientName: `al-leith-racing-mobile-${place}`,
        GenerateSecret: false,
        ExplicitAuthFlows: ['ALLOW_USER_SRP_AUTH'],
        PreventUserExistenceErrors: 'ENABLED',
        EnableTokenRevocation: true,
        AccessTokenValidity: 15,
        IdTokenValidity: 15,
        RefreshTokenValidity: 43200,
        TokenValidityUnits: {
          AccessToken: 'minutes',
          IdToken: 'minutes',
          RefreshToken: 'minutes',
        },
        RefreshTokenRotation: {
          Feature: 'ENABLED',
          RetryGracePeriodSeconds: 10,
        },
        AllowedOAuthFlowsUserPoolClient: false,
      });
    },
  );

  it.each(['development', 'preview', 'production'])(
    'lets a pass read the email and change only the language field in %s',
    (place) => {
      template(place).hasResourceProperties('AWS::Cognito::UserPoolClient', {
        ReadAttributes: ['email'],
        WriteAttributes: ['locale'],
      });
    },
  );

  // Cognito lets every app write the fields a pool demands, whatever the list above says.
  it('demands no field when an account is made', () => {
    const pool = Object.values(
      template('production').findResources('AWS::Cognito::UserPool'),
    )[0]!.Properties;

    expect(pool.Schema).toBeUndefined();
  });

  // Installed apps carry the client's id, and a new name here would make a new client with a new id.
  it('stays the same client when its settings change', () => {
    const clients = template('preview').findResources(
      'AWS::Cognito::UserPoolClient',
    );

    expect(Object.keys(clients)).toEqual(['UserPoolMobileClient046093C2']);
  });

  it('prints the pool and client ids and nothing secret', () => {
    const outputs = template('preview').toJSON().Outputs as Record<
      string,
      unknown
    >;

    // CDK adds ExportsOutput* values for the stacks that read these; they are not ours to print.
    const printed = Object.keys(outputs).filter(
      (key) => !key.startsWith('ExportsOutput'),
    );

    expect(printed.sort()).toEqual([
      'UserPoolArn',
      'UserPoolClientId',
      'UserPoolId',
    ]);
  });
});
