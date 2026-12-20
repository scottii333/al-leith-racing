import { rolePlanFromProcess, scramVerifier } from './roles.js';

const PASSWORD = 'a-generated-password-32-characters';
const base = {
  DATABASE_URL: 'postgres://alr_owner@db.example.com:5432/alr',
  DATABASE_PASSWORD: PASSWORD,
  DATABASE_SSL: 'true',
  DATABASE_ADMIN_USER: 'alr_admin',
  DATABASE_ADMIN_PASSWORD: 'the-master-password-from-aws',
  DATABASE_APP_PASSWORD: 'another-generated-password-32-ch',
};

describe('rolePlanFromProcess', () => {
  it('plans nothing when the master user is not given (this computer)', () => {
    expect(
      rolePlanFromProcess({
        DATABASE_URL: 'postgres://alr:alr_local_only@localhost:5433/alr',
      }),
    ).toBeUndefined();
  });

  it('names the three users and connects the master user to the same database', () => {
    const plan = rolePlanFromProcess(base)!;
    expect(plan.owner).toEqual({ name: 'alr_owner', password: PASSWORD });
    expect(plan.app.name).toBe('alr_app');
    expect(plan.admin.connectionString).toBe(
      'postgres://alr_admin:the-master-password-from-aws@db.example.com:5432/alr',
    );
    expect(plan.admin.ssl).toBeDefined();
  });

  it('refuses half a set of master settings', () => {
    const { DATABASE_APP_PASSWORD: _left, ...half } = base;
    expect(() => rolePlanFromProcess(half)).toThrow(/go together/);
  });

  it('refuses a short password and a name that is not plain', () => {
    expect(() =>
      rolePlanFromProcess({ ...base, DATABASE_APP_PASSWORD: 'short' }),
    ).toThrow();
    expect(() =>
      rolePlanFromProcess({ ...base, DATABASE_APP_USER: 'Alr App;' }),
    ).toThrow();
    expect(() =>
      rolePlanFromProcess({ ...base, DATABASE_PASSWORD: 'short' }),
    ).toThrow(/password of 20/);
  });

  it('refuses the same user twice, so the server could never be the owner', () => {
    expect(() =>
      rolePlanFromProcess({ ...base, DATABASE_APP_USER: 'alr_owner' }),
    ).toThrow(/three different/);
  });
});

describe('scramVerifier', () => {
  it('writes the stored form, never the plain password, with a new salt each time', () => {
    const salt = Buffer.from('0123456789abcdef');
    const verifier = scramVerifier('pencil', salt);
    expect(verifier).toMatch(
      /^SCRAM-SHA-256\$4096:[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/,
    );
    expect(verifier).not.toContain('pencil');
    expect(verifier).toBe(scramVerifier('pencil', salt));
    expect(scramVerifier('pencil')).not.toBe(scramVerifier('pencil'));
  });
});
