import 'reflect-metadata';
import 'dotenv/config';

import app from './app';
import { env } from './config/env';

app.listen(env.port, () => {
  console.log(`Fashion API listening on ${env.port} (${env.nodeEnv})`);
});
