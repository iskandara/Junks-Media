// The junks-media Worker. Cloudflare serves the built site (dist/) as static assets and only runs
// this code for /api/* (see run_worker_first in wrangler.jsonc) and for the nightly timer.
//
//   POST /api/contact   contact and booking form (worker/contact.ts)
//   cron 00:05 WIB      calls the build's deploy hook, so shows whose end date has passed move
//                       from Upcoming to Past without anyone touching them
//
// Secret DEPLOY_HOOK_URL: Workers & Pages > junks-media > Settings > Build > Deploy hooks (create one
// for main), then add its URL under Settings > Variables and secrets as a Secret.

import { handleContact, type ContactEnv } from './contact';

interface Env extends ContactEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DEPLOY_HOOK_URL?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact' || pathname === '/api/contact/') return handleContact(request, env);
    if (pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    // Anything else: the static site, with its own 404 page for unknown paths.
    return env.ASSETS.fetch(request);
  },

  async scheduled(_event: unknown, env: Env): Promise<void> {
    if (!env.DEPLOY_HOOK_URL) {
      console.warn('rebuild: DEPLOY_HOOK_URL is not set, skipping the nightly rebuild');
      return;
    }
    const res = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST' });
    if (!res.ok) throw new Error(`Deploy hook returned ${res.status}: ${await res.text()}`);
    console.log('rebuild: deploy hook triggered');
  },
};
