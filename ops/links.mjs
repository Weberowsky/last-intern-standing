// Prints the private links. Do not paste the output anywhere public.
import { api, BOSS, bossEnv } from './lib.mjs';
const s = api('GET', `/v1/sprites/${BOSS}`);
const env = bossEnv();
console.log(`site    ${s.url}  (${s.url_settings?.auth === 'public' ? 'PUBLIC' : 'private: only you, signed in to Fly'})`);
console.log(`judges  ${s.url}/?judge=${env.JUDGE_CODE}`);
console.log(`desk    ${s.url}/desk/${env.DESK_KEY}`);
