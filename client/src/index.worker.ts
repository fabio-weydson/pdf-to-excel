import { Hono } from 'hono';
import { serveStatic } from 'hono/cloudflare-workers';

const app = new Hono();

// Serve static files from the 'dist' directory
app.use('/*', serveStatic({ root: './' }));

// For SPA routing: fallback to index.html if not found
app.get('*', serveStatic({ path: './index.html' }));

export default app;
