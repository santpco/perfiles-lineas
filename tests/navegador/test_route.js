// Modo «Entre estaciones» con el fichero precalculado real. Sin red externa.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const HTML = process.argv[2], PRE = process.argv[3], OUT = process.argv[4];
fs.mkdirSync(OUT, { recursive: true });
const NM = path.join(__dirname, '..', '..', 'node_modules');
const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const errs = [], R = {}, ok = (k, c, i) => { R[k] = c ? 'OK' : 'FALLA ' + (i === undefined ? '' : JSON.stringify(i)) };
(async () => {
  const browser = await chromium.launch();
  for (const vp of [{ width: 1500, height: 950, n: 'pc' }, { width: 390, height: 844, n: 'movil' }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 });
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u.startsWith('http://perfiles.test/')) return u.includes('perfiles-adif.json') ? r.fulfill({ contentType: 'application/json', body: fs.readFileSync(PRE) }) : r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(HTML) });
      if (u.includes('leaflet@1.9.4/dist/leaflet.js')) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(NM + '/leaflet/dist/leaflet.js') });
      if (u.includes('leaflet@1.9.4/dist/leaflet.css')) return r.fulfill({ contentType: 'text/css', body: fs.readFileSync(NM + '/leaflet/dist/leaflet.css') });
      if (u.includes('chart.js@4.4.1')) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(NM + '/chart.js/dist/chart.umd.js') });
      if (u.includes('/interpreter')) return r.fulfill({ contentType: 'application/json', body: '{"elements":[]}' });
      if (/\.(png|jpg)(\?|$)/.test(u) || u.includes('/tile/')) return r.fulfill({ contentType: 'image/png', body: tinyPng });
      return r.abort();
    });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error' && !/404|ERR_FAILED/.test(m.text())) errs.push(vp.n + ': ' + m.text()) });
    page.on('pageerror', e => errs.push(vp.n + ' PAGEERROR ' + e.message));
    await page.goto('http://perfiles.test/');
    await page.waitForFunction(() => PRE && LINE_INDEX.length > 50, null, { timeout: 20000 });
    await page.click('#mRoute');
    // búsqueda sin tildes ni letras propias
    await page.click('#rtA'); await page.keyboard.type('sagunto');
    await page.waitForSelector('#acBox:not([hidden]) .ac-it');
    const first = await page.textContent('#acBox .ac-it .ac-n');
    if (vp.n === 'pc') ok('«sagunto» encuentra Sagunt', first === 'Sagunt', first);
    await page.keyboard.press('Enter');
    await page.click('#rtB'); await page.keyboard.type('zaragoza delic');
    await page.waitForSelector('#acBox:not([hidden]) .ac-it');
    await page.keyboard.press('Enter');
    const vals = await page.evaluate(() => [rtA.value, rtB.value]);
    if (vp.n === 'pc') ok('elige con Intro', vals[0] === 'Sagunt' && vals[1] === 'Zaragoza-Delicias', vals);
    await page.screenshot({ path: OUT + '/cabecera_' + vp.n + '.png', clip: { x: 0, y: 0, width: vp.width, height: Math.min(vp.height, 300) } });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => lineMode && curTitle.indexOf('Ruta') === 0 && pData.length > 50, null, { timeout: 20000 });
    const r1 = await page.evaluate(() => ({ t: curTitle, legs: document.querySelectorAll('.leg').length, chk: /Comprobación/.test(document.getElementById('rsA').textContent), det: !!document.querySelector('details.sc-det:not([open])') }));
    if (vp.n === 'pc') {
      ok('Sagunt → Zaragoza: perfil', r1.t === 'Ruta · Sagunt → Zaragoza-Delicias' && r1.legs >= 2, r1);
      ok('sin recuadro de comprobación', !r1.chk);
      ok('escala del gráfico plegada', r1.det);
    }
    await page.screenshot({ path: OUT + '/ruta_' + vp.n + '.png' });
    if (vp.n === 'pc') {
      // opciones: Madrid → Valladolid (080 alta velocidad o 100 convencional)
      await page.fill('#rtA', 'madrid chamartin'); await page.fill('#rtB', 'valladolid campo');
      await page.evaluate(() => routeProfileUi());
      await page.waitForFunction(() => curTitle.indexOf('Valladolid') > 0, null, { timeout: 10000 });
      const r2 = await page.evaluate(() => ({ n: document.querySelectorAll('.ropt').length, a: rtA.value, txt: [...document.querySelectorAll('.ropt')].map(x => x.textContent) }));
      ok('Madrid → Valladolid: varias opciones', r2.n >= 2 && /Chamart/.test(r2.a), r2);
      R['  opciones'] = r2.txt.join(' | ');
      const km0 = await page.evaluate(() => pData[pData.length - 1].distKm);
      await page.click('.ropt:nth-child(2)');
      const km1 = await page.evaluate(() => ({ km: pData[pData.length - 1].distKm, on: document.querySelector('.ropt.on') === document.querySelector('.ropt:nth-child(2)') }));
      ok('elegir la opción 2 cambia el perfil', km1.on && Math.abs(km1.km - km0) > 5, [km0, km1]);
      await page.screenshot({ path: OUT + '/opciones_pc.png' });
      // estación de paso
      await page.click('#rtAdd'); await page.keyboard.type('avila');
      await page.waitForSelector('#acBox:not([hidden]) .ac-it'); await page.keyboard.press('Enter');
      await page.evaluate(() => routeProfileUi());
      await page.waitForFunction(() => stations.some(s => s.name === 'Ávila'), null, { timeout: 10000 });
      ok('pasando por Ávila', await page.evaluate(() => document.querySelector('.rt-via').value === 'Ávila' && stations.some(s => s.name === 'Ávila')));
      await page.click('#rtAdd'); await page.click('#rtAdd');
      ok('máximo 3 estaciones de paso', await page.evaluate(() => document.querySelectorAll('.rt-via').length === 3 && rtAdd.disabled));
      await page.evaluate(() => { document.querySelectorAll('.rt-x').forEach((b, i) => { if (i > 0) b.click() }) });
      ok('quitar estación de paso', await page.evaluate(() => document.querySelectorAll('.rt-via').length === 1 && !rtAdd.disabled));
      // ⇄ invierte todo el orden
      await page.click('.swap');
      await page.waitForFunction(() => curTitle.indexOf('Ruta · Valladolid') === 0, null, { timeout: 10000 });
      ok('⇄ invierte origen, paso y destino', await page.evaluate(() => /Valladolid/.test(rtA.value) && /Chamart/.test(rtB.value) && document.querySelector('.rt-via').value === 'Ávila'));
      // errores claros
      await page.fill('#rtA', 'Estación inventada'); await page.evaluate(() => routeProfileUi());
      ok('estación desconocida: aviso', /No encuentro la estación/.test(await page.textContent('#rsA')));
      // modo recordado y modo línea
      await page.reload(); await page.waitForFunction(() => PRE && LINE_INDEX.length > 50, null, { timeout: 20000 });
      ok('recuerda el modo «Entre estaciones»', await page.evaluate(() => !document.getElementById('uiRoute').hidden));
      await page.click('#mLine'); await page.fill('#lineIn', '600'); await page.evaluate(() => lineProfile());
      await page.waitForFunction(() => curTitle.indexOf('600') >= 0, null, { timeout: 10000 });
      const r5 = await page.evaluate(() => ({ n: pData.length, legs: !!document.querySelector('.legs'), chk: /Comprobación/.test(document.getElementById('rsA').textContent), v: (document.querySelector('.vtog') || {}).textContent || '' }));
      ok('modo línea sin recorrido ni comprobación', r5.n > 300 && !r5.legs && !r5.chk, r5);
      ok('leyenda «Vmax orientativa»', !r5.v || r5.v.trim() === 'Vmax orientativa', r5.v);
    }
    await ctx.close();
  }
  R['errores de consola'] = errs;
  if (errs.length) R['errores de consola'] = 'FALLA ' + JSON.stringify(errs);
  console.log(JSON.stringify(R, null, 1));
  await browser.close();
})();
