import { Hono } from 'hono';
import { serveStatic } from 'hono/cloudflare-workers';

// @ts-expect-error - manifest is injected by wrangler
import manifest from '__STATIC_CONTENT_MANIFEST';

const app = new Hono();

// Serve static files from the 'dist' directory
app.use('/*', serveStatic({ root: './', manifest } as any));

// For SPA routing: fallback to index.html if not found
app.get('*', serveStatic({ path: './index.html', manifest } as any));

export default app;
