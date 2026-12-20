import type { EnvironmentConfig } from './load-config.js';

// The GitHub repository that may deploy. The two numbers are GitHub's own ids (public, not secrets): a deleted and re-created repository with the same name gets new ones, so it could not take over the trust.
export const GITHUB = {
  repository: 'scottii333/al-leith-racing',
  repositoryId: '1402966785',
  deployWorkflow: '.github/workflows/deploy-backend.yml',
  branch: 'refs/heads/main',
} as const;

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
    /** The task definition family of the server; the one-off migrate task is a run of the same family. */
    taskFamily: `${prefix}-api`,
    /** The roles the server's task runs as; the deploy role may hand them to ECS, nothing else. */
    taskRolePrefix: `${prefix}-api-`,
    database: `${prefix}-database`,
    snapshotPrefix: `${prefix}-predeploy-`,
  } as const;
}
