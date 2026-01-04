import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createClient } from '@supabase/supabase-js';
import i18next from 'i18next';

import ptBRTranslations from './locales/pt-BR/translation.json' with { type: 'json' };
import enTranslations from './locales/en/translation.json' with { type: 'json' };


import converterRoutes from './routes/converterRoutes.js';

// Load environment variables for local Node.js development
if (typeof process !== 'undefined' && process.env.NODE_ENV !== 'production') {
  try {
    const dotenv = await import('dotenv');
    dotenv.config();
  } catch (e) {
    // dotenv might not be available in Worker environment even in dev
  }
}

const app = new Hono();

// i18n initialization
i18next.init({
  fallbackLng: 'pt-BR',
  preload: ['pt-BR', 'en'],
  resources: {
    'pt-BR': { translation: ptBRTranslations },
    'en': { translation: enTranslations }
  }
});

app.use('*', cors());
app.use('*', async (c, next) => {
  const lang = c.req.header('accept-language')?.split(',')[0] || 'pt-BR';
  c.set('t', (key, options) => i18next.t(key, { ...options, lng: lang }));
  
  const supabaseUrl = c.env?.SUPABASE_URL || (typeof process !== 'undefined' ? process.env.SUPABASE_URL : undefined);
  const supabaseKey = c.env?.SUPABASE_KEY || (typeof process !== 'undefined' ? process.env.SUPABASE_KEY : undefined);
  
  if (supabaseUrl && supabaseKey) {
    c.set('supabase', createClient(supabaseUrl, supabaseKey));
  }
  
  return await next();
});

app.get('/', (c) => c.text('PDF Bank Statement Converter API'));

app.onError((err, c) => {
  console.error('Hono Error:', err);
  return c.json({ error: 'Internal Server Error', message: err.message }, 500);
});

app.route('/api', converterRoutes);

export default app;






