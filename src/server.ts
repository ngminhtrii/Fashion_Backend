import 'reflect-metadata';
import 'dotenv/config';

import app from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  console.log(`Fashion API listening on ${env.port} (${env.nodeEnv})`);
  console.log(
    `Rate limit: ${env.rateLimitEnabled ? 'enabled' : 'disabled'} (RATE_LIMIT_ENABLED)`,
  );
});
