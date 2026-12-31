const { chromium } = require('playwright'); const fs = require('fs');
const [demo, out, onlyLang] = process.argv.slice(2);
const SCREENS = [['01-today','/today'],['02-family','/family'],['03-insights','/dashboard'],['04-growth','/growth'],['05-reminders','/reminders'],['06-health-file','/health'],['07-emergency','/health/print'],['08-rewards','/rewards']];
(async () => { const b = await chromium.launch();
 for (const l of (onlyLang ? [onlyLang] : ['en','hi','bn'])) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, permissions: ['notifications'], userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
  await ctx.addInitScript(() => { try { Object.defineProperty(Notification, 'permission', { get: () => 'granted' }); } catch {} });
  await ctx.addInitScript(([s, l]) => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('fitly:family:v1', s); localStorage.setItem('fitly:lang', l); localStorage.setItem('fitly:tour:v1','done'); localStorage.setItem('fitly:analytics:off','1'); sessionStorage.setItem('seeded','1'); } }, [fs.readFileSync(demo,'utf8'), l]);
  const demoData = JSON.parse(fs.readFileSync(demo,'utf8'));
  const user = { id: 'demo-user', name: 'Asha', email: 'demo@example.com', image: null, emailVerified: true, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' };
  await ctx.route('**/api/auth/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ session: { id: 's', userId: user.id, expiresAt: '2027-12-01T00:00:00Z', token: 't' }, user }) }));
  await ctx.route('**/api/sync', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: demoData, now: Date.now() }) }));
  await ctx.route('**/api/settings', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ lang: l }) }));
  const p = await ctx.newPage();
  for (const [name, url] of SCREENS) {
    await p.goto('http://localhost:3100' + url); await p.waitForTimeout(2200);
    await p.addStyleTag({ content: '.pwa-stack,.sync-nudge,.sync-urgent,.app-notice,.alert-banner,.alert-backdrop,.fx-chips,nextjs-portal,.header-install,.perm-card{display:none!important}' }).catch(()=>{});
    await p.screenshot({ path: `${out}/${l}-${name}.png` });
  }
  await ctx.close(); }
 await b.close(); })();
