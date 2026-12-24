import type { EnvironmentConfig } from './load-config.js';

// The GitHub repository that may deploy. The two numbers are GitHub's own ids (public, not secrets): a deleted and re-created repository with the same name gets new ones, so it could not take over the trust.
export const GITHUB = {
  repository: 'scottii333/al-leith-racing',
  ownerId: '145848529',
  repositoryId: '1402966785',
  deployWorkflow: '.github/workflows/deploy-backend.yml',
  branch: 'refs/heads/main',
} as const;

// GitHub puts the two ids into the sign-in subject of this repository (its "immutable subject" setting is on), so the subject must be written the same way.
export function githubSubject(environment: string): string {
  const [owner, repo] = GITHUB.repository.split('/');
  return `repo:${owner}@${GITHUB.ownerId}/${repo}@${GITHUB.repositoryId}:environment:${environment}`;
}

// The names of the things the deploy workflow touches. The api stack must create them with exactly these names, so the deploy role can be limited to them.
export function deployNames(config: Pick<EnvironmentConfig, 'name'>) {
  const prefix = `alr-${config.name}`;
  return {
    /** The GitHub Environment (Settings > Environments) whose runs may use this place's role. */
    githubEnvironment: config.name,
    roleName: `${prefix}-github-deploy`,
    repository: `${prefix}-api`,
    cluster: `${prefix}-api`,
    service: `${prefix}-api`,
    /** The task definition family of the running server. */
    taskFamily: `${prefix}-api`,
    /** The family of the one-off task that changes the database; it holds the owner's and master's passwords, which the server never does (decision 0101). */
    migrateFamily: `${prefix}-migrate`,
    /** The family of the nightly clean-up; the deploy workflow gives it the new image too (decision 0122). */
    cleanUpFamily: `${prefix}-cleanup`,
    /** The roles the tasks run as (the migrate task's end in -migrate-task and -migrate-execution, the clean-up's in -cleanup-task and -cleanup-execution); the deploy role may hand them to ECS, nothing else. */
    taskRolePrefix: `${prefix}-api-`,
    database: `${prefix}-database`,
    snapshotPrefix: `${prefix}-predeploy-`,
  } as const;
}
