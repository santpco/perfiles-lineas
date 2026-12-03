// Ejecuta todas las pruebas: node tests/ejecutar.js  (o npm test)
// 1. Separa los dos <script> de web/index.html.  2. Pruebas de lógica.  3. Pruebas en navegador (si Playwright está instalado).
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const RAIZ = path.join(__dirname, '..'), HTML = path.join(RAIZ, 'web', 'index.html'), PRE = path.join(RAIZ, 'web', 'perfiles-adif.json');
const TMP = path.join(__dirname, '.tmp'); fs.mkdirSync(TMP, { recursive: true });
const bloques = [...fs.readFileSync(HTML, 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
bloques.forEach((b, i) => fs.writeFileSync(path.join(TMP, 'script' + i + '.js'), b));
const S1 = path.join(TMP, 'script1.js'), RUTA = path.join(TMP, 'vacio.js'); fs.writeFileSync(RUTA, '');
let fallos = 0;
function run(nombre, args, bien) {
  let out = '';
  try { out = execFileSync(process.execPath, args, { encoding: 'utf8', timeout: 600000, stdio: ['ignore', 'pipe', 'pipe'] }) }
  catch (e) { out = (e.stdout || '') + (e.stderr || '') + '\n' + e.message }
  const ok = bien(out); if (!ok) fallos++;
  console.log((ok ? '✔ ' : '✘ ') + nombre); if (!ok) console.log(out.split('\n').slice(-25).join('\n'));
}
const L = f => path.join(__dirname, 'logica', f), N = f => path.join(__dirname, 'navegador', f);
for (const f of ['script0.js', 'script1.js']) run('sintaxis ' + f, ['--check', path.join(TMP, f)], () => true);
run('lógica: trazado, estructuras, sentido', [L('t1.js'), S1], o => /FALLOS 0/.test(o));
run('lógica: cambio de servidor', [L('t2.js'), S1], o => /OK: pasa al segundo servidor/.test(o));
run('lógica: tope de pendiente y reparación', [L('t3.js'), S1], o => /FALLOS 0/.test(o));
run('lógica: ramales y ancho de vía (datos inventados)', [L('t7.js'), S1], o => /FALLOS 0/.test(o));
run('lógica: relleno de huecos (datos inventados)', [L('t8.js'), S1], o => /FALLOS 0/.test(o));
run('lógica: búsqueda, ancho y opciones de ruta (fichero real)', [L('t6.js'), S1], o => /FALLOS 0/.test(o));
let pw = true; try { require.resolve('playwright') } catch (e) { pw = false }
if (!pw) console.log('… pruebas en navegador omitidas: instala con «npm install» y «npx playwright install chromium»');
else {
  const OUT = path.join(TMP, 'capturas');
  const sinFalla = o => /\{[\s\S]*\}/.test(o) && !/"FALLA/.test(o) && !/PAGEERROR/.test(o);
  run('navegador: web completa', [N('test_web.js'), HTML, OUT], sinFalla);
  run('navegador: comprobación con la realidad', [N('test_chk.js'), HTML, OUT], sinFalla);
  run('navegador: modo entre estaciones', [N('test_route.js'), HTML, PRE, OUT], sinFalla);
}
console.log(fallos ? '\n' + fallos + ' prueba(s) con fallos' : '\nTodo correcto');
process.exit(fallos ? 1 : 0);
