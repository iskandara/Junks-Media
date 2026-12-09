// The junks-media Worker. Cloudflare serves the built site (dist/) as static assets straight from the
// edge; this code only runs for the nightly timer.
//
//   cron 00:05 WIB      calls the build's deploy hook, so shows whose end date has passed move
//                       from Upcoming to Past without anyone touching them
//
// Secret DEPLOY_HOOK_URL: Workers & Pages > junks-media > Settings > Build > Deploy hooks (create one
// for main), then add its URL under Settings > Variables and secrets as a Secret.
// (There is no contact form: "Send email" on the site opens the visitor's own mail app.)

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DEPLOY_HOOK_URL?: string;
}

export default {
  // Only reached if a request ever falls through the static assets; serve the site as usual.
  async fetch(request: Request, env: Env): Promise<Response> {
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
