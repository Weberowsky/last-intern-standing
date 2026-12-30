import { serve } from '@hono/node-server';
import { internApp } from './app.ts';
import { canned } from './canned.ts';
import { Memory } from './memory.ts';
import { openrouter } from './openrouter.ts';

const port = Number(process.env.PORT ?? 8798);
const provider = process.env.PROVIDER === 'openrouter' ? openrouter({ model: process.env.MODEL ?? 'anthropic/claude-sonnet-5.6' }) : canned;
serve({ fetch: internApp(new Memory(process.env.INTERN_DIR ?? 'data/intern'), provider).fetch, port, hostname: '0.0.0.0' });
console.log(`intern on ${port}, provider ${provider.name}`);
