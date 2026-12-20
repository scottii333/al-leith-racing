import { runPreviewSeed } from './preview-seed.run.js';

// npm run build, then npm run seed:preview (on AWS: a one-off task of the image with this command). Refuses unless APP_ENV is exactly "preview".
process.exitCode = await runPreviewSeed(process.env);
