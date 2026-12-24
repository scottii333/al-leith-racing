import { ENVIRONMENT_NAMES } from '../lib/config/environments.js';
import { templateOf } from './helpers.js';

const BACKUP_DAYS = { development: 1, preview: 1, production: 14 };
const SIZE = {
  development: 'db.t4g.micro',
  preview: 'db.t4g.micro',
  production: 'db.t4g.micro',
};

describe.each(ENVIRONMENT_NAMES)('data stack of %s', (place) => {
  const template = templateOf(place, 'data');
  const production = place === 'production';
  const [database] = Object.values(
    template.findResources('AWS::RDS::DBInstance'),
  );
  const properties = database?.Properties ?? {};

  it('holds exactly one PostgreSQL 18 database that is not public', () => {
    template.resourceCountIs('AWS::RDS::DBInstance', 1);
    expect(properties).toMatchObject({
      Engine: 'postgres',
      EngineVersion: '18',
      PubliclyAccessible: false,
      Port: '5432',
    });
  });

  it('encrypts the disk with our own key, and the key rotates', () => {
    expect(properties.StorageEncrypted).toBe(true);
    expect(properties.KmsKeyId).toBeDefined();
    template.hasResourceProperties('AWS::KMS::Key', {
      EnableKeyRotation: true,
    });
  });

  it('refuses connections without TLS', () => {
    template.hasResourceProperties('AWS::RDS::DBParameterGroup', {
      Family: 'postgres18',
      Parameters: { 'rds.force_ssl': '1' },
    });
    expect(properties.DBParameterGroupName).toBeDefined();
  });

  it('keeps automatic backups for the number of days of the place', () => {
    expect(properties.BackupRetentionPeriod).toBe(BACKUP_DAYS[place]);
  });

  it('pays for no second copy yet, and has deletion protection in production only', () => {
    expect(properties.MultiAZ).toBe(false);
    expect(properties.DeletionProtection).toBe(production);
    expect(database?.DeletionPolicy).toBe(production ? 'Retain' : 'Delete');
  });

  it('uses the small server size of the place and no Performance Insights', () => {
    expect(properties.DBInstanceClass).toBe(SIZE[place]);
    expect(properties.EnablePerformanceInsights).toBe(false);
  });

  it('lives in the isolated rooms behind the database door only', () => {
    const subnetGroup = JSON.stringify(
      template.findResources('AWS::RDS::DBSubnetGroup'),
    );
    expect(subnetGroup).toContain('databaseSubnet');
    expect(subnetGroup).not.toContain('publicSubnet');
    const doors = JSON.stringify(properties.VPCSecurityGroups);
    expect(doors).toContain('DatabaseSecurityGroup');
    expect(doors).not.toContain('ApiSecurityGroup');
  });

  it('gets its password from Secrets Manager, never written in the template', () => {
    template.hasResourceProperties('AWS::SecretsManager::Secret', {
      Name: `alr/${place}/database/master`,
      GenerateSecretString: { PasswordLength: 30 },
    });
    expect(JSON.stringify(properties.MasterUserPassword)).toContain(
      '{{resolve:secretsmanager:',
    );
    const secret = Object.values(
      template.findResources('AWS::SecretsManager::Secret'),
    )[0];
    expect(secret?.DeletionPolicy).toBe(production ? 'Retain' : 'Delete');
  });

  it('makes a password of letters, digits and - . _ only, safe inside a web address', () => {
    const secret = Object.values(
      template.findResources('AWS::SecretsManager::Secret'),
    )[0];
    const excluded: string =
      secret?.Properties.GenerateSecretString.ExcludeCharacters;
    for (const char of ['@', '/', ':', '%', '#', '?', '^', '=', ',', '+']) {
      expect(excluded).toContain(char);
    }
    for (const char of ['-', '.', '_']) {
      expect(excluded).not.toContain(char);
    }
  });

  it('keeps the key and the logs in production only', () => {
    const policy = production ? 'Retain' : 'Delete';
    for (const type of ['AWS::KMS::Key', 'AWS::Logs::LogGroup']) {
      for (const resource of Object.values(template.findResources(type))) {
        expect(resource.DeletionPolicy).toBe(policy);
      }
    }
  });
});
