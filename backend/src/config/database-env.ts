import { z } from 'zod';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export function isLocalDatabase(url: string) {
  return LOCAL_HOSTS.includes(new URL(url).hostname);
}

// The database settings alone, so a one-off task (migrations) needs no Cognito settings.
export const databaseShape = {
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // The password kept apart from the address, so on AWS the address is a plain setting and only the password comes from Secrets Manager. The address then carries the user name and no password.
  DATABASE_PASSWORD: z.string().min(1).optional(),
  // Encrypts the link to the database and checks who answers. Required for any database that is not on this computer.
  DATABASE_SSL: z.stringbool().default(false),
  // The certificates to trust; empty means the Amazon RDS bundle kept in certs/ (the RDS rule, decision 0035).
  DATABASE_SSL_CA_FILE: z.string().min(1).optional(),
};

const databaseSchema = z.object(databaseShape);

// One place for the two TLS rules, so the server and the one-off tasks cannot drift apart (OWASP API8, ASVS 12.3).
export function checkDatabaseTls(
  env: z.infer<typeof databaseSchema>,
  context: z.RefinementCtx,
) {
  const url = new URL(env.DATABASE_URL);
  if (env.DATABASE_PASSWORD !== undefined && url.password !== '')
    context.addIssue({
      code: 'custom',
      path: ['DATABASE_PASSWORD'],
      message: 'the password is in the address already; give it only once',
    });
  // The pg library lets a "?sslmode=disable" in the address beat our setting, so TLS is set only by DATABASE_SSL.
  if ([...url.searchParams.keys()].some((key) => /^(ssl|uselibpq)/i.test(key)))
    context.addIssue({
      code: 'custom',
      path: ['DATABASE_URL'],
      message: 'put TLS in DATABASE_SSL, not in the address',
    });
  if (!env.DATABASE_SSL && !isLocalDatabase(env.DATABASE_URL))
    context.addIssue({
      code: 'custom',
      path: ['DATABASE_SSL'],
      message:
        'a database that is not on this computer needs DATABASE_SSL=true',
    });
}

// For the one-off tasks, which read only the database settings.
export const databaseEnvSchema = databaseSchema.superRefine(checkDatabaseTls);
