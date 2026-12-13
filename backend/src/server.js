import { env } from './config/env.js';
import { createApp } from './app.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`PeoplePulse AI backend listening on http://localhost:${env.port}`);
});
