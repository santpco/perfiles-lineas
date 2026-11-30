const vm=require('vm'),fs=require('fs');
const code=fs.readFileSync(process.argv[2],'utf8');
const ctx={console,Promise,Math,JSON,String,Array,Float64Array,Int32Array,Object,isFinite,parseInt,parseFloat,URLSearchParams,
  fetch:()=>Promise.reject(new Error('sin red')),location:{search:''},document:{getElementById:()=>null},localStorage:{getItem:()=>null,setItem:()=>{}},
  setTimeout,clearTimeout,AbortController,activeTimeouts:[],elevCache:{},scheduleSaveElevCache:()=>{},coordKey:(a,b)=>a.toFixed(5)+','+b.toFixed(5),hasV:a=>a.some(x=>x),
  hav:function(a1,o1,a2,o2){var R=6371000,r=Math.PI/180,d1=r*(a2-a1),d2=r*(o2-o1);var a=Math.sin(d1/2)**2+Math.cos(r*a1)*Math.cos(r*a2)*Math.sin(d2/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}};
vm.createContext(ctx);vm.runInContext(code,ctx);
let ok=0,bad=0;const T=(name,cond,info)=>{if(cond){ok++}else{bad++;console.log('FALLA:',name,info||'')}};
// --- 1. Túnel bajo un monte, con la boca en ladera alta y estribo de puente en el río
// Recta de 10 km hacia el este. Terreno: 100 m. Túnel de 4,0 a 5,0 km. Puente de 7,0 a 7,5 km.
const lat0=40, dlon=1/(111320*Math.cos(40*Math.PI/180)); // grados por metro
const mk=(m)=>({lat:lat0,lon:-1+m*dlon});
const ways=[
 {tags:{railway:'rail',maxspeed:'160'},geometry:[mk(0),mk(4000)]},
 {tags:{railway:'rail',tunnel:'yes',maxspeed:'120'},geometry:[mk(4000),mk(5000)]},
 {tags:{railway:'rail',maxspeed:'160'},geometry:[mk(5000),mk(7000)]},
 {tags:{railway:'rail',bridge:'yes',maxspeed:'160'},geometry:[mk(7000),mk(7500)]},
 {tags:{railway:'rail',embankment:'yes'},geometry:[mk(7500),mk(8500)]},
 {tags:{railway:'rail',maxspeed:'200'},geometry:[mk(8500),mk(10000)]},
];
const b=ctx.buildLinePath(ways);
T('longitud ~10 km',Math.abs(b.lengthM-10000)<60,b.lengthM);
let path=b.path; if(path[0].lon>path[path.length-1].lon){ /* el algoritmo puede salir al revés */ }
const smp=ctx.sampleLine(path,250);
const badm=ctx.markUnreliable(smp,200);
// terreno inventado: 100 m, monte 300 m en el túnel, río a 20 m bajo el puente, 60 m bajo el terraplén
const east=s=>(s.lon+1)/dlon; // metros desde el oeste
const terr=m=> (m>3950&&m<5050)?300:((m>6950&&m<7550)?20:((m>7500&&m<8500)?60:100));
const open=smp.filter((s,i)=>!badm[i]); open.forEach(s=>s.alt=terr(east(s)));
ctx.interpolateStructures(smp,badm); ctx.smoothOpen(smp,badm);
const mx=Math.max(...smp.map(s=>s.alt)),mn=Math.min(...smp.map(s=>s.alt));
T('sin pico del monte en el túnel',mx<=100.5,mx);
T('sin bajada al río en el puente ni al pie del terraplén',mn>=99.5,mn);
T('ningún punto a <200 m de boca o estribo usa el terreno', smp.every((s,i)=>{const m=east(s);const near=[4000,5000,7000,7500].some(x=>Math.abs(m-x)<199);return !near||badm[i]}));
T('se piden menos puntos (solo fiables)',open.length<smp.length,open.length+'/'+smp.length);
// velocidad por tramo
const vAt=m=>{const s=smp.reduce((a,x)=>Math.abs(east(x)-m)<Math.abs(east(a)-m)?x:a);return s.v};
T('velocidad 160 / 120 túnel / 200',vAt(2000)===160&&vAt(4500)===120&&vAt(9500)===200,[vAt(2000),vAt(4500),vAt(9500)]);
T('terraplén sin maxspeed = 0',vAt(8000)===0,vAt(8000));
T('color solo túnel/puente',smp.every(s=>['','t','b'].includes(s.g)));
// --- 2. speedOf
T('speedOf',ctx.speedOf({maxspeed:'160'})===160&&ctx.speedOf({maxspeed:'100 mph'})===161&&ctx.speedOf({maxspeed:'none'})===0&&ctx.speedOf({})===0);
// --- 3. nombre -> extremos
const E=n=>JSON.stringify(ctx.lineEnds({name:n}));
const cases={'Línia València-Canviador de la Boella':['València','Canviador de la Boella'],'L-626 Cáceres Ag. Km. 82,2 a Bif. Peñas Blancas':['Cáceres Ag. Km. 82,2','Bif. Peñas Blancas'],'FFCC Sagunt - Bifurcación Teruel':['Sagunt','Bifurcación Teruel'],'Línia Salou-Port Aventura - Tarragona':['Salou','Tarragona'],'Línea 100 Madrid-Chamartín - Hendaya':['Madrid','Hendaya']};
for(const n in cases)T('lineEnds '+n,E(n)===JSON.stringify(cases[n]),E(n));
T('from/to tienen prioridad',JSON.stringify(ctx.lineEnds({name:'X-Y',from:'A',to:'B'}))==='["A","B"]');
// --- 4. orientar: estaciones al revés -> se invierte
const prof={p:[[0,10,0,0,'t',100],[1,20,0,0,'',120],[2,30,0,0,'',0]],st:[['Canviador',0,10,0,0],['València - Estació del Nord',2,30,0,0]]};
const o=ctx.orientProfile(JSON.parse(JSON.stringify(prof)),{name:'Línia València-Canviador de la Boella'});
T('orienta: km 0 en València',o.st[0][0].startsWith('València')&&o.st[0][1]===0,JSON.stringify(o.st));
T('orienta: tramos desplazados bien',JSON.stringify(o.p.map(r=>r.slice(0,6)))===JSON.stringify([[0,30,0,0,'',120],[1,20,0,0,'t',100],[2,10,0,0,'',0]]),JSON.stringify(o.p));
const o2=ctx.orientProfile(JSON.parse(JSON.stringify(prof)),{name:'Línea 999'});
T('sin pistas: no cambia',o2.st[0][0]==='Canviador');
console.log(`OK ${ok}  FALLOS ${bad}`);
