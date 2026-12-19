import { App } from 'aws-cdk-lib';
import { buildApp } from '../lib/app.js';
import { loadConfig } from '../lib/config/load-config.js';

const app = new App();
const config = loadConfig({
  context: (key) => app.node.tryGetContext(key),
  env: process.env,
});

buildApp(config, app).synth();
