import { serve } from '@hono/node-server';
import app from './index.js';

const port = process.env.PORT || 3000;
console.log(`Node Server running on port ${port}`);
serve({ fetch: app.fetch, port });
