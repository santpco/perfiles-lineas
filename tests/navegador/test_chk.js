// Prueba completa de la web con red simulada (línea inventada tipo 600).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const HTML = process.argv[2], OUT = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const NM = path.join(__dirname, '..', '..', 'node_modules');

// ---------- Línea simulada: de sur (València) a norte (La Boella), 30 km, doble vía ----------
const LAT0 = 39.45, LON0 = -0.30, MPD = 111320;           // metros por grado de latitud
const latOf = m => LAT0 + m / MPD;
const dLon = 1 / (MPD * Math.cos(LAT0 * Math.PI / 180));  // grados de longitud por metro
const base = m => 10 + m * 0.005;                          // rasante real: 5 ‰ (10 → 160 m)
const terrain = m => base(m)
  + 400 * Math.exp(-(((m - 8500) / 350) ** 2))             // monte sobre el túnel (8,0–9,0 km)
  - 60 * Math.exp(-(((m - 15300) / 400) ** 2))             // valle del río bajo el puente (15,0–15,6 km)
  - 15 * Math.exp(-(((m - 16000) / 300) ** 2));            // hondonada bajo el terraplén (15,6–16,4 km)
const pieces = [[0, 8000, {}], [8000, 9000, { tunnel: 'yes', maxspeed: '120' }], [9000, 15000, {}],
  [15000, 15600, { bridge: 'yes' }], [15600, 16400, { embankment: 'yes' }], [16400, 22000, {}], [22000, 30000, { maxspeed: '200' }]];
let wid = 1000;
const ways = [];
for (const off of [-2, 2]) for (const [a, b, extra] of pieces) {
  const g = []; for (let m = a; m <= b; m += 200) g.push({ lat: +latOf(m).toFixed(7), lon: +(LON0 + off * dLon).toFixed(7) });
  ways.push({ type: 'way', id: wid++, tags: Object.assign({ railway: 'rail', ref: '600', maxspeed: '160' }, extra), geometry: g });
}
const stn = (type, name, m, offM) => {
  const c = { lat: latOf(m), lon: LON0 + offM * dLon };
  return type === 'node' ? { type, id: wid++, lat: c.lat, lon: c.lon, tags: { railway: 'station', name } }
    : { type, id: wid++, center: c, tags: { railway: 'station', name } };
};
const stations = [stn('node', 'València - Estació del Nord', 0, 73), Object.assign(stn('node', 'El Puig', 6000, 0),{}),
  stn('way', 'Benicàssim', 12000, 110), stn('way', 'Torreblanca', 20000, 139), stn('node', 'Lejos de la vía', 25000, 500),
  stn('node', 'Canviador de la Boella', 30000, 0)];

stations[1].tags.ele='40';stations[5].tags.ele='154';
let overpassCalls = [], elevPoints = 0, preJson = null;
const consoleErrors = [];
const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

async function setup(context) {
  await context.route('**/*', async route => {
    const u = route.request().url();
    if (u.startsWith('http://perfiles.test/')) {
      if (u.endsWith('perfiles-adif.json')) return preJson ? route.fulfill({ status: 200, contentType: 'application/json', body: preJson }) : route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(HTML) });
    }
    if (u.includes('leaflet@1.9.4/dist/leaflet.js')) return route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(NM + '/leaflet/dist/leaflet.js') });
    if (u.includes('leaflet@1.9.4/dist/leaflet.css')) return route.fulfill({ contentType: 'text/css', body: fs.readFileSync(NM + '/leaflet/dist/leaflet.css') });
    if (u.includes('chart.js@4.4.1')) return route.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(NM + '/chart.js/dist/chart.umd.js') });
    if (u.includes('/interpreter')) {
      const q = route.request().postData() || '';
      overpassCalls.push(u);
      if (u.includes('maps.mail.ru')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ elements: [], remark: 'runtime error: Query timed out in "query" at line 1 after 69 seconds.' }) });
      if (decodeURIComponent(q).includes('rel["route"="railway"]')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ elements: [{ type: 'relation', id: 18368664, tags: { ref: '600', name: 'Línia València-Canviador de la Boella' } }] }) });
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ elements: ways.concat(stations) }) });
    }
    if (u.includes('api.open-meteo.com/v1/elevation')) {
      const p = new URL(u).searchParams, la = p.get('latitude').split(',').map(Number);
      elevPoints += la.length;
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ elevation: la.map(x => +terrain((x - LAT0) * MPD).toFixed(1)) }) });
    }
    if (/\.(png|jpg)(\?|$)/.test(u) || u.includes('/tile/')) return route.fulfill({ contentType: 'image/png', body: tinyPng });
    return route.abort();
  });
}

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1500, height: 950 }, acceptDownloads: true });
  await setup(context);
  const page = await context.newPage();
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) });
  page.on('pageerror', e => consoleErrors.push('PAGEERROR ' + e.message));
  const R = {};
  const ok = (k, c, info) => { R[k] = c ? 'OK' : 'FALLA ' + (info === undefined ? '' : JSON.stringify(info)) };

  await page.goto('http://perfiles.test/');
  await page.evaluate(() => { window.ELEV_WAIT_MS = 30 });
  await page.waitForFunction(() => window.LINE_INDEX && LINE_INDEX.length > 0, null, { timeout: 20000 });
  ok('sin logo ni marca en la página', await page.evaluate(() => !document.getElementById('logoHeader') && !new RegExp(atob('cmVuZmV8Y2FtcHVzfGV0cGNv'),'i').test(document.documentElement.outerHTML)));

  // ---- perfil de línea ----
  overpassCalls = [];
  await page.fill('#lineIn', '600');
  await page.evaluate(() => lineProfile());
  await page.waitForFunction(() => lineMode && pData.length > 50 && document.getElementById('cv'), null, { timeout: 60000 });
  ok('pasa al 2º servidor si el 1º da runtime error', overpassCalls.length === 2 && overpassCalls[1].includes('private.coffee'), overpassCalls);
  const st = await page.evaluate(() => stations.map(s => [s.name, +s.distKm.toFixed(2)]));
  ok('km 0 en València (sentido automático)', st[0][0].startsWith('València') && st[0][1] < 0.5, st);
  ok('estaciones: puntos y áreas, sin la lejana', JSON.stringify(st.map(s => s[0])) === JSON.stringify(['València - Estació del Nord', 'El Puig', 'Benicàssim', 'Torreblanca', 'Canviador de la Boella']), st);
  const err = await page.evaluate((code) => { const base = new Function('m', code); let mx = 0, at = 0; pData.forEach(p => { const e = Math.abs(p.alt - base(p.distKm * 1000)); if (e > mx) { mx = e; at = p.distKm } }); return [Math.round(mx * 10) / 10, at] }, 'return 10+m*0.005');
  ok('altitud: sin picos de monte ni bajadas de río (error máx ≤ 8 m)', err[0] <= 8, err);
  R['  error máximo frente a la rasante real'] = err[0] + ' m en km ' + err[1];
  const sp = await page.evaluate(() => { const v = km => pData.reduce((a, p) => Math.abs(p.distKm - km) < Math.abs(a.distKm - km) ? p : a).v; return [v(3), v(8.5), v(26)] });
  ok('velocidad por tramo 160 / 120 túnel / 200', JSON.stringify(sp) === '[160,120,200]', sp);
  ok('casilla de velocidad visible y apagada', await page.evaluate(() => !!document.querySelector('.vtog input') && !showSpeed && chart.data.datasets.length === 1));
  const chk = await page.evaluate(() => { const n=[...document.querySelectorAll('#rsA .okbox')].map(e=>e.textContent).join(' | '); return n });
  R['nota de comprobación'] = chk;
  ok('comprobación visible', /Comprobación/.test(chk) && /2 estaciones con altitud en OSM/.test(chk));
  await page.screenshot({ path: OUT + '/1_linea.png' });

  await page.click('.vtog input');
  ok('al marcarla, el gráfico añade la velocidad', await page.evaluate(() => showSpeed && chart.data.datasets.length === 2 && chart.options.scales.y2.display));
  await page.screenshot({ path: OUT + '/2_linea_velocidad.png' });

  // PNG
  let dl = page.waitForEvent('download'); await page.evaluate(() => dlImgHigh()); let d = await dl; await d.saveAs(OUT + '/perfil_alta.png');
  R['PNG alta'] = (await d.suggestedFilename()) + ' ' + fs.statSync(OUT + '/perfil_alta.png').size + ' bytes';
  // CSV con velocidad
  dl = page.waitForEvent('download'); await page.evaluate(() => dlCSV()); d = await dl; await d.saveAs(OUT + '/perfil.csv');
  const csv = fs.readFileSync(OUT + '/perfil.csv', 'utf8');
  ok('CSV con columna vmax_kmh', /km;latitud;longitud;altitud_m;estacion;estructura;vmax_kmh/.test(csv) && /;tunel;120/.test(csv), csv.split('\n').slice(0, 8));
  ok('CSV con nombres de estación', /"Benicàssim"/.test(csv) && /"València - Estació del Nord"/.test(csv));

  // Invertir sentido y volver
  const before = await page.evaluate(() => JSON.stringify(pData.map(p => [p.distKm, p.alt, p.s, p.v])));
  await page.evaluate(() => reverseLine());
  const rev = await page.evaluate(() => [stations[0].name, pData.find(p => p.s === 't') ? pData.find(p => p.s === 't').v : null]);
  ok('invertir: empieza en La Boella; el túnel sigue a 120', rev[0].startsWith('Canviador') && rev[1] === 120, rev);
  await page.evaluate(() => reverseLine());
  ok('invertir dos veces = igual', before === await page.evaluate(() => JSON.stringify(pData.map(p => [p.distKm, p.alt, p.s, p.v]))));

  // Importar el CSV exportado
  await page.evaluate(() => { showSpeed = false; clearAll() });
  const fc = page.waitForEvent('filechooser'); await page.evaluate(() => importCSV()); await (await fc).setFiles(OUT + '/perfil.csv');
  await page.waitForFunction(() => pData.length > 50 && document.getElementById('cv'), null, { timeout: 10000 });
  const imp = await page.evaluate(() => ({ chart: !!document.getElementById('cv') && !!chart, speed: showSpeed && hasSpeed(), tun: pData.some(p => p.s === 't'), br: pData.some(p => p.s === 'b'), st: stations.length, note: (document.querySelector('#rsA .okbox') || {}).textContent || '' }));
  ok('importar CSV: el gráfico sigue visible (antes se borraba)', imp.chart && /importado/.test(imp.note), imp);
  ok('importar CSV: conserva túneles, puentes, estaciones y velocidad', imp.speed && imp.tun && imp.br && imp.st === 5, imp);
  await page.screenshot({ path: OUT + '/3_importado.png' });

  // Modo manual (clics en el mapa)
  await page.evaluate(() => { clearAll(); [[39.46, -0.30], [39.50, -0.30], [39.55, -0.30]].forEach(c => map.fire('click', { latlng: L.latLng(c[0], c[1]) })) });
  await page.evaluate(() => generate());
  await page.waitForFunction(() => !lineMode && pData.length > 10 && document.getElementById('cv'), null, { timeout: 60000 });
  ok('modo manual sigue funcionando y sin casilla de velocidad', await page.evaluate(() => !document.querySelector('.vtog')));
  await page.screenshot({ path: OUT + '/4_manual.png' });

  // Fichero precalculado: la línea sale al momento
  preJson = await page.evaluate(() => computeLineProfile({ id: 18368664, ref: '600', name: 'Línia València-Canviador de la Boella' }).then(p => JSON.stringify({ version: 2, lines: { 18368664: p } })));
  overpassCalls = []; const ep0 = elevPoints;
  await page.goto('http://perfiles.test/');
  await page.waitForFunction(() => window.PRE && LINE_INDEX.length > 0, null, { timeout: 20000 });
  await page.fill('#lineIn', '600'); await page.evaluate(() => lineProfile());
  await page.waitForFunction(() => lineMode && pData.length > 50, null, { timeout: 5000 });
  ok('precalculado: perfil al momento, sin pedir altitudes', elevPoints === ep0, { elev: elevPoints - ep0 });

  preJson = null;
  await page.goto('http://perfiles.test/?preparar');
  await page.evaluate(() => { window.ELEV_WAIT_MS = 30 });
  await page.waitForFunction(() => document.getElementById('prepGo'), null, { timeout: 20000 });
  const dls = []; page.on('download', d => dls.push(d));
  await page.evaluate(() => prepRun());
  await page.waitForFunction(() => !prepRunning, null, { timeout: 60000 });
  R['registro preparación'] = await page.evaluate(() => document.getElementById('prepLog').innerText);
  await page.evaluate(() => prepDownload());
  await page.waitForTimeout(1500);
  for (const d of dls) { await d.saveAs(OUT + '/' + d.suggestedFilename()); }
  R['descargas'] = dls.map(d => d.suggestedFilename());
  R['informe'] = fs.existsSync(OUT + '/comprobacion-lineas.csv') ? fs.readFileSync(OUT + '/comprobacion-lineas.csv', 'utf8') : 'NO';
  R['puntos de altitud pedidos (toda la prueba)'] = elevPoints;
  R['errores de consola'] = consoleErrors.filter(e => !/favicon|ERR_FAILED|net::/.test(e));
  console.log(JSON.stringify(R, null, 1));
  await browser.close();
})().catch(e => { console.error('ERROR DE PRUEBA', e); process.exit(1) });
