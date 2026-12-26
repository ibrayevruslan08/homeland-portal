// Agent journey without a server (data.js api empty): registration, filters, every free unit page, calculator, KP, PDF in both brands, WhatsApp, mobile.
const {chromium} = require('playwright'); const fs = require('fs'), path = require('path');
// local mode: the copy of data.js served to the test has no server URL, so accounts stay in the browser
const data = fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8').replace(/api: *'[^']*'/, "api: ''");
const B = process.env.BASE || 'http://localhost:8766/', OUT = process.env.OUT || '/tmp/shots';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({viewport:{width:1440, height:900}, acceptDownloads:true, locale:"ru-RU"}); await ctx.route('**/data.js*', r => r.fulfill({body:data, contentType:'application/javascript'})); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('PE ' + e.message)); pg.on('console', m => {if (m.type() === 'error') errs.push('CE ' + m.text())});
  pg.on('requestfailed', r => {if (!/fonts\.(googleapis|gstatic)/.test(r.url())) errs.push('RF ' + r.url())});
  pg.on('response', r => {if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url())});
  const panel = async () => {await pg.waitForSelector('#drw.on .drw', {timeout:8000}); await pg.waitForTimeout(150); await pg.waitForFunction(() => {const e = document.querySelector('.pvb'); return e && !e.classList.contains('busy') && e.querySelectorAll('.pvs img').length}, null, {timeout:120000})};
  const shut = async () => {await pg.click('.drw header [data-act=kp-close]'); await pg.waitForTimeout(400)};
  let fails = 0; const ok = (c, m) => {if (!c) fails++; console.log((c ? 'OK  ' : 'FAIL') + ' ' + m)};
  await pg.goto(B); await pg.waitForTimeout(800);
  ok(!(await pg.content()).includes('Пока сервер'), 'no "server not connected" text');
  // registration validation
  await pg.click('[data-act=reg] >> nth=0'); await pg.waitForTimeout(300);
  await pg.click('#authf button.gold'); ok((await pg.textContent('#autherr')).length > 0, 'empty registration shows error: ' + await pg.textContent('#autherr'));
  await pg.fill('[name=fn]', 'Иван'); await pg.fill('[name=ln]', 'Сидоров'); await pg.fill('[name=agency]', 'Sun Realty'); await pg.fill('[name=phone]', '+90 533 111 22 33'); await pg.fill('[name=pass]', 'secret12');
  await pg.click('#authf button.gold'); await pg.waitForTimeout(300); ok((await pg.textContent('#autherr')).toLowerCase().includes('почт') || (await pg.textContent('#autherr')).toLowerCase().includes('email'), 'email required: ' + await pg.textContent('#autherr'));
  await pg.fill('[name=email]', 'ivan@example.com'); await pg.click('#authf button.gold'); await pg.waitForTimeout(800);
  ok((await pg.evaluate(() => location.hash)) === '#/units', 'after registration -> units');
  // logout / wrong pass / login
  await pg.click('[data-act=logout]'); await pg.waitForTimeout(400); ok(await pg.isVisible('.hero'), 'logout -> landing');
  await pg.click('[data-act=login] >> nth=0'); await pg.fill('[name=phone]', '+905331112233'); await pg.fill('[name=pass]', 'wrongpass'); await pg.click('#authf button.gold'); await pg.waitForTimeout(400);
  ok((await pg.textContent('#autherr')).includes('Неверный'), 'wrong password rejected');
  await pg.fill('[name=pass]', 'secret12'); await pg.click('#authf button.gold'); await pg.waitForTimeout(600); ok((await pg.evaluate(() => location.hash)) === '#/units', 'login works');
  // KPI + filters
  ok(await pg.isVisible('.kpis'), 'KPI tiles visible');
  const nFree = await pg.evaluate(() => CCAPP.UNITS.filter(u => u.st === 'a').length);
  ok((await pg.textContent('.cnt')).startsWith(String(nFree)), 'count = free units ' + nFree);
  for (const p of ['ve', 'br', 'gr', 'oa']) {
    await pg.click('[data-f=p] button[data-v=' + p + ']'); await pg.waitForTimeout(150);
    const exp = await pg.evaluate(p => CCAPP.UNITS.filter(u => u.st === 'a' && u.pid === p).length, p);
    ok((await pg.textContent('.cnt')).startsWith(String(exp)), 'filter ' + p + ': ' + exp);
  }
  await pg.click('[data-f=p] button[data-v=all]'); await pg.click('[data-f=r] button[data-v="2+1"]'); await pg.waitForTimeout(150); ok(true, '2+1 everywhere: ' + await pg.textContent('.cnt'));
  await pg.click('[data-f=r] button[data-v=all]');
  await pg.selectOption('[data-f=max]', '90000'); await pg.waitForTimeout(200);
  const cheap = await pg.evaluate(() => CCAPP.UNITS.filter(u => u.st === 'a' && u.price && u.price <= 90000).length); ok((await pg.textContent('.cnt')).startsWith(String(cheap)), 'budget filter ' + cheap);
  await pg.selectOption('[data-f=max]', '0'); await pg.fill('[data-f=q]', 'Long Beach'); await pg.waitForTimeout(200); ok(true, 'search "Long Beach": ' + await pg.textContent('.cnt'));
  await pg.fill('[data-f=q]', ''); await pg.waitForTimeout(100);
  await pg.selectOption('[data-f=st]', 'all'); await pg.waitForTimeout(200); ok((await pg.textContent('.cnt')).startsWith('91'), 'all statuses: ' + await pg.textContent('.cnt'));
  await pg.selectOption('[data-f=st]', 'a');
  await pg.selectOption('[data-f=st]', 'all'); await pg.click('[data-f=view] [data-v=table]'); await pg.waitForTimeout(200); ok((await pg.$$eval('.ulist tbody tr', x => x.length)) === 48, 'table view 48 rows');
  await pg.click('[data-act=more]'); await pg.waitForTimeout(200); ok((await pg.$$eval('.ulist tbody tr', x => x.length)) === 91, 'show more -> 91');
  await pg.selectOption('[data-f=st]', 'a'); await pg.waitForTimeout(200);
  // cabinet: project strip, row preview, KP box
  ok((await pg.$$eval('.pstrip .ps', x => x.length)) === 6, 'project strip 6');
  await pg.click('.ulist tr[data-sel] >> nth=3 >> td >> nth=2'); await pg.waitForTimeout(200); const sk3 = await pg.$eval('.ulist tr.usel', e => e.dataset.sel); ok(await pg.$eval('.selc [data-act=add]', e => e.dataset.key) === sk3, 'row click shows unit card ' + sk3);
  await pg.click('.selc [data-act=add]'); await panel(); await pg.click('.drw header [data-act=kp-close]'); await pg.waitForTimeout(450); ok((await pg.$$eval('.kpbox li', x => x.length)) === 1, 'KP box lists added unit'); await pg.click('.kpbox li [data-act=kp-rm]'); await pg.waitForTimeout(200); ok(!(await pg.$('.kpbox li')), 'KP box remove');
  await pg.click('.pstrip .ps[data-p=gr]'); await pg.waitForTimeout(200); ok((await pg.textContent('.cnt')).startsWith('7'), 'strip filters Gold 7'); await pg.click('.pstrip .ps[data-p=gr]'); await pg.waitForTimeout(200);
  await pg.screenshot({path:OUT + '/a-table.png'});
  await pg.click('[data-f=view] [data-v=cards]'); await pg.waitForTimeout(200); ok((await pg.$$eval('.uc', x => x.length)) === 31, 'cards view 31 free');
  await pg.click('.side a.pj[data-p=oa]'); await pg.waitForTimeout(300); ok((await pg.textContent('.cnt')).startsWith('7'), 'sidebar project link -> Oasis 7');
  // every free unit page
  const keys = await pg.evaluate(() => CCAPP.UNITS.filter(u => u.st === 'a').map(u => u.key));
  const bad = [];
  for (const k of keys) {
    const [pid, id] = k.split(':'); await pg.goto(B + '#/u/' + pid + '/' + encodeURIComponent(id)); await pg.waitForTimeout(60);
    const t = await pg.evaluate(() => ({calc:!!document.querySelector('#calc .sumbox'), imgs:document.querySelectorAll('.gal .g').length, bad:/NaN|undefined|Infinity|null/.test(document.querySelector('main, .main').innerText)}));
    if (!t.calc || !t.imgs || t.bad) bad.push(k + JSON.stringify(t));
  }
  ok(!bad.length, 'all ' + keys.length + ' free unit pages render ' + bad.slice(0, 5).join(';'));
  // sold unit page
  const sk = await pg.evaluate(() => CCAPP.UNITS.find(u => u.st === 's').key); const [sp, si] = sk.split(':');
  await pg.goto(B + '#/u/' + sp + '/' + encodeURIComponent(si)); await pg.waitForTimeout(200); ok(!(await pg.$('[data-act=addcalc]')), 'sold unit cannot be added');
  // calculator presets on Velocity
  await pg.goto(B + '#/u/ve/20'); await pg.waitForTimeout(300);
  for (const id of ['ve', 'vesp', 'cash', 'own']) {
    const btn = await pg.$('[data-act=preset][data-id=' + id + ']'); if (!btn) continue;
    await btn.click(); await pg.waitForTimeout(100); const nan = (await pg.textContent('#calc')).match(/NaN|undefined|Infinity/); ok(!nan, 'preset ' + id + ' total ' + await pg.textContent('.sumbox .big b'));
  }
  await pg.click('[data-act=preset][data-id=ve]'); await pg.waitForTimeout(100);
  ok((await pg.textContent('#calc')).includes('из 36'), 'Velocity plan has 36 instalments');
  await pg.fill('[data-c=disc]', '5000'); await pg.waitForTimeout(100); ok((await pg.textContent('.sumbox')).includes('скидка'), 'discount applied');
  await pg.fill('[data-c=price]', ''); await pg.waitForTimeout(100); ok(!(await pg.textContent('#calc')).match(/NaN|Infinity/), 'empty price no NaN');
  await pg.fill('[data-c=price]', '139000'); await pg.waitForTimeout(100);
  await pg.click('[data-act=addcalc]'); await panel(); ok(true, 'adding from the calculator opens the panel'); await shut();
  await pg.goto(B + '#/u/gr/2'); await pg.waitForTimeout(300); await pg.click('[data-act=preset][data-id=grcash]').catch(() => {}); await pg.waitForTimeout(100); await pg.click('[data-act=addcalc]'); await pg.waitForTimeout(300); await shut();
  await pg.goto(B + '#/u/oa/2'); await pg.waitForTimeout(300); await pg.click('[data-act=addcalc]'); await pg.waitForTimeout(300); await shut();
  // offer
  await pg.goto(B + '#/offer'); await panel(); ok((await pg.$$eval('.ku', x => x.length)) === 3, 'offer has 3 units');
  await pg.fill('[data-o=note]', 'Хороший вариант под аренду.'); await panel(); await pg.screenshot({path:OUT + '/a-offer.png'});
  for (const brand of ['cc', 'agent']) {
    await pg.click('[data-act=kp-brand][data-v=' + brand + ']'); await pg.waitForTimeout(300);
    const dl = pg.waitForEvent('download', {timeout:120000}); await pg.click('[data-act=kp-pdf]'); const d = await dl; await d.saveAs(OUT + '/kp-' + brand + '.pdf');
    ok(/^[\x20-\x7e]+\.pdf$/.test(d.suggestedFilename()), 'pdf ' + brand + ' ' + d.suggestedFilename());
  }
  await panel(); await pg.click('[data-act=kp-view]'); await pg.waitForSelector('.pv-p img'); ok(true, 'full-size pages ' + await pg.$$eval('.pv-p img', x => x.length)); await pg.click('[data-act=dclose]');
  // whatsapp on a computer (no «Share» menu): download + wa.me link
  const dl2 = pg.waitForEvent('download', {timeout:120000}); await pg.click('.drw [data-ch=whatsapp]'); await dl2;
  ok(await pg.isVisible('.snd a[href^="https://wa.me/?text="]'), 'whatsapp dialog with wa.me link'); await pg.click('[data-act=dclose]'); await shut();
  // offers list
  await pg.goto(B + '#/offers'); await pg.waitForTimeout(300); const n0 = await pg.$$eval('.oc', x => x.length); ok(n0 === 1, 'saved offers ' + n0);
  await pg.click('[data-act=dup]'); await panel(); await shut(); ok((await pg.$$eval('.oc', x => x.length)) === 2, 'duplicate saved');
  await pg.click('.oc:nth-child(1) [data-act=del]'); await pg.click('.oc:nth-child(1) [data-act=del]'); await pg.waitForTimeout(300); ok((await pg.$$eval('.oc', x => x.length)) === 1, 'delete needs two clicks');
  await pg.click('[data-act=open]'); await panel(); ok((await pg.$$eval('.ku', x => x.length)) === 3, 'open offer');
  await pg.click('[data-act=newkp]'); await pg.waitForTimeout(300); ok((await pg.evaluate(() => location.hash)) === '#/units' && !(await pg.$('.pill')), 'new empty KP');
  // profile + agency logo
  await pg.goto(B + '#/me'); await pg.waitForTimeout(300); await pg.fill('[name=role]', 'Эксперт'); await pg.click('#proff button.gold'); await pg.waitForTimeout(300);
  await pg.setInputFiles('#logof', __dirname + '/../img/hl-icon.png'); await pg.waitForTimeout(800); ok(await pg.isVisible('.lp img'), 'agency logo uploaded');
  // projects + docs + lightbox
  await pg.goto(B + '#/projects'); await pg.waitForTimeout(300); ok((await pg.$$eval('.pcard', x => x.length)) === 6, 'projects list 6');
  for (const p of ['ve', 'br', 'gr', 'oa']) {await pg.goto(B + '#/p/' + p); await pg.waitForTimeout(250); const r = await pg.$$eval('table.ut tbody tr', x => x.length); const txt = await pg.textContent('.main'); ok(r > 0 && !/NaN|undefined/.test(txt), 'project ' + p + ' rows ' + r)}
  for (const p of ['vo', 'co']) {await pg.goto(B + '#/p/' + p); await pg.waitForTimeout(250); const txt = await pg.textContent('.main'); ok(txt.includes('по запросу') && !/NaN|undefined|Свободных юнитов сейчас нет/.test(txt), 'project ' + p + ' price on request')}
  await pg.goto(B + '#/p/vo'); await pg.waitForTimeout(300); await pg.click('.mp >> nth=0'); await pg.waitForTimeout(300); ok(await pg.isVisible('#lbimg'), 'lightbox opens'); await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('Escape');
  await pg.goto(B + '#/docs'); await pg.waitForTimeout(300); ok((await pg.textContent('.main')).includes('Google'), 'docs page with Drive link');
  // single unit agent PDF with logo
  await pg.goto(B + '#/u/br/1'); await pg.waitForTimeout(300); await pg.click('[data-act=addcalc]'); await panel(); await pg.click('[data-act=kp-brand][data-v=agent]'); await pg.waitForTimeout(200);
  const dl3 = pg.waitForEvent('download', {timeout:120000}); await pg.click('[data-act=kp-pdf]'); await (await dl3).saveAs(OUT + '/kp-single-agent.pdf'); ok(true, 'single-unit agent PDF');
  await pg.reload(); await pg.waitForTimeout(600); ok((await pg.$$eval('.ku', x => x.length)) === 1, 'draft and the open panel persist after reload');
  // mobile
  const m = await ctx.newPage(); await m.setViewportSize({width:390, height:844}); await m.goto(B + '#/units'); await m.waitForTimeout(600);
  await m.click('[data-act=menu]'); await m.waitForTimeout(400); ok(await m.evaluate(() => document.querySelector('#side').classList.contains('open')), 'mobile menu opens');
  await m.click('#side nav a[href="#/projects"]'); await m.waitForTimeout(400); ok(!(await m.evaluate(() => document.querySelector('#side').classList.contains('open'))), 'mobile menu closes after navigation');
  for (const r of ['#/units', '#/u/ve/20', '#/offer', '#/offers', '#/docs', '#/me', '#/p/ve', '#/p/vo', '#/projects']) {await m.goto(B + r); await m.waitForTimeout(350); const w = await m.evaluate(() => document.documentElement.scrollWidth); ok(w <= 392, 'mobile width ' + r + ' ' + w)}
  await m.goto(B + '#/units'); await m.waitForTimeout(300); await m.screenshot({path:OUT + '/m-units.png'});
  await m.goto(B + '#/offer'); await m.waitForTimeout(300); await m.screenshot({path:OUT + '/m-offer.png', fullPage:true}); await m.click('.drw header [data-act=kp-close]'); await m.waitForTimeout(400);
  const lp = await ctx.newPage(); await lp.setViewportSize({width:390, height:844}); await lp.evaluate(() => 0); await m.click('[data-act=logout]').catch(() => {});
  await m.goto(B); await m.waitForTimeout(500); const lw = await m.evaluate(() => document.documentElement.scrollWidth); ok(lw <= 392, 'mobile landing width ' + lw); await m.screenshot({path:OUT + '/m-land.png', fullPage:true});
  console.log(errs.join('\n') || 'no console errors'); console.log(fails ? fails + ' FAILED' : 'ALL OK'); await b.close();
})();
