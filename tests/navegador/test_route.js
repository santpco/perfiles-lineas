// Modo «Entre estaciones» con el fichero precalculado real (89 líneas). Sin red externa.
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
      if (u.startsWith('http://perfiles.test/')) return u.endsWith('perfiles-adif.json') ? r.fulfill({ contentType: 'application/json', body: fs.readFileSync(PRE) }) : r.fulfill({ contentType: 'text/html; charset=utf-8', body: fs.readFileSync(HTML) });
      if (u.includes('leaflet@1.9.4/dist/leaflet.js')) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(NM + '/leaflet/dist/leaflet.js') });
      if (u.includes('leaflet@1.9.4/dist/leaflet.css')) return r.fulfill({ contentType: 'text/css', body: fs.readFileSync(NM + '/leaflet/dist/leaflet.css') });
      if (u.includes('chart.js@4.4.1')) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(NM + '/chart.js/dist/chart.umd.js') });
      if (u.includes('/interpreter')) return r.fulfill({ contentType: 'application/json', body: '{"elements":[]}' });
      if (/\.(png|jpg)(\?|$)/.test(u) || u.includes('/tile/')) return r.fulfill({ contentType: 'image/png', body: tinyPng });
      return r.abort();
    });
    const page = await ctx.newPage();
    page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(vp.n + ': ' + m.text()) });
    page.on('pageerror', e => errs.push(vp.n + ' PAGEERROR ' + e.message));
    await page.goto('http://perfiles.test/');
    await page.waitForFunction(() => PRE && LINE_INDEX.length > 50, null, { timeout: 20000 });
    await page.click('#mRoute');
    const nOpt = await page.evaluate(() => document.querySelectorAll('#stList option').length);
    if (vp.n === 'pc') ok('lista de estaciones cargada', nOpt > 800, nOpt);
    await page.fill('#rtA', 'Sagunt'); await page.fill('#rtB', 'Zaragoza-Delicias');
    await page.screenshot({ path: OUT + '/cabecera_' + vp.n + '.png', clip: { x: 0, y: 0, width: vp.width, height: Math.min(vp.height, 260) } });
    await page.click('text=▶ Perfil de ruta');
    await page.waitForFunction(() => lineMode && pData.length > 50 && document.getElementById('cv'), null, { timeout: 20000 });
    const r1 = await page.evaluate(() => ({ t: curTitle, km: pData[pData.length - 1].distKm, legs: [...document.querySelectorAll('.leg')].map(x => x.textContent), st0: stations[0].name, stN: stations[stations.length - 1].name }));
    if (vp.n === 'pc') {
      ok('Sagunt → Zaragoza: título', r1.t === 'Ruta · Sagunt → Zaragoza-Delicias', r1.t);
      ok('Sagunt → Zaragoza: varias líneas', r1.legs.length >= 2 && /610/.test(r1.legs[0]), r1.legs);
      ok('Sagunt → Zaragoza: estaciones de los extremos', r1.st0 === 'Sagunt' && r1.stN === 'Zaragoza-Delicias', [r1.st0, r1.stN]);
      R['  longitud'] = r1.km + ' km; ' + r1.legs.join(' → ');
    }
    await page.screenshot({ path: OUT + '/ruta_' + vp.n + '.png', fullPage: false });
    if (vp.n === 'pc') {
      // intercambiar: recalcula en sentido contrario
      await page.click('.swap');
      await page.waitForFunction(() => curTitle === 'Ruta · Zaragoza-Delicias → Sagunt', null, { timeout: 10000 });
      const r2 = await page.evaluate(() => ({ km: pData[pData.length - 1].distKm, a0: pData[0].alt, st0: stations[0].name }));
      ok('⇄ intercambia y recalcula', Math.abs(r2.km - r1.km) < 0.01 && r2.st0 === 'Zaragoza-Delicias', r2);
      // dentro de una línea
      await page.fill('#rtA', 'Ávila'); await page.fill('#rtB', 'valladolid campo grande');
      await page.click('text=▶ Perfil de ruta');
      await page.waitForFunction(() => curTitle.indexOf('Ávila') > 0, null, { timeout: 10000 });
      const r3 = await page.evaluate(() => ({ km: pData[pData.length - 1].distKm, a: [pData[0].alt, pData[pData.length - 1].alt], b: document.getElementById('rtB').value, legs: document.querySelectorAll('.leg').length }));
      ok('dentro de una línea (100): Ávila → Valladolid', r3.legs === 1 && r3.km > 120 && r3.km < 140 && /Valladolid ?- ?Campo Grande/.test(r3.b), r3);
      R['  Ávila → Valladolid'] = r3.km + ' km, ' + r3.a.join(' m → ') + ' m (reales: 1.130 y 694)';
      // errores claros
      await page.fill('#rtA', 'Estación inventada'); await page.click('text=▶ Perfil de ruta');
      ok('origen desconocido: aviso', /No encuentro la estación de origen/.test(await page.textContent('#rsA')));
      await page.fill('#rtA', 'Santander'); await page.fill('#rtB', 'Cádiz'); await page.click('text=▶ Perfil de ruta');
      const t4 = await page.textContent('#rsA');
      ok('sin vía entre redes: aviso o perfil', /No hay vía|Ruta/.test(t4 + (await page.evaluate(() => curTitle))), t4.slice(0, 120));
      R['  Santander → Cádiz'] = (await page.evaluate(() => curTitle)) + ' | ' + t4.slice(0, 100);
      // CSV y modo recordado
      await page.reload(); await page.waitForFunction(() => PRE && LINE_INDEX.length > 50, null, { timeout: 20000 });
      ok('recuerda el modo «Entre estaciones»', await page.evaluate(() => !document.getElementById('uiRoute').hidden && document.getElementById('mRoute').classList.contains('on')));
      await page.click('#mLine');
      ok('vuelve al modo línea', await page.evaluate(() => document.getElementById('uiRoute').hidden && !document.getElementById('uiLine').hidden));
      await page.fill('#lineIn', '600'); await page.evaluate(() => lineProfile());
      await page.waitForFunction(() => curTitle.indexOf('600') >= 0, null, { timeout: 10000 });
      ok('modo línea sigue igual (600 del fichero)', await page.evaluate(() => pData.length > 300 && !document.querySelector('.legs')));
    }
    await ctx.close();
  }
  R['errores de consola'] = errs;
  console.log(JSON.stringify(R, null, 1));
  await browser.close();
})();
