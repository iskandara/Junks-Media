// Daily rebuild: calls the Cloudflare Pages deploy hook shortly after midnight WIB,
// so shows whose end date has passed move from Upcoming to Past without anyone touching them.
// Secret: DEPLOY_HOOK_URL (wrangler secret put DEPLOY_HOOK_URL)

interface Env { DEPLOY_HOOK_URL: string }

export default {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    if (!env.DEPLOY_HOOK_URL) throw new Error('DEPLOY_HOOK_URL is not set');
    const res = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST' });
    if (!res.ok) throw new Error(`Deploy hook returned ${res.status}: ${await res.text()}`);
    console.log('rebuild: deploy hook triggered');
  },
};
