// Rutas: búsqueda tolerante, ancho de vía, opciones y estaciones de paso (fichero real)
const vm=require('vm'),fs=require('fs'),path=require('path');
const hav=(a1,o1,a2,o2)=>{var R=6371000,r=Math.PI/180,d1=r*(a2-a1),d2=r*(o2-o1);var a=Math.sin(d1/2)**2+Math.cos(r*a1)*Math.cos(r*a2)*Math.sin(d2/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))};
const el={hidden:true,addEventListener(){},classList:{toggle(){}},setAttribute(){},children:[],value:''};
const ctx={console:{warn(){},log(){}},Promise,Math,JSON,String,Array,Float64Array,Int32Array,Uint8Array,Object,isFinite,parseInt,parseFloat,URLSearchParams,fetch:()=>Promise.reject(1),location:{search:''},
 document:{getElementById:()=>el,querySelectorAll:()=>[],addEventListener(){},createElement:()=>el,body:{appendChild(){}}},window:{addEventListener(){},innerWidth:1000},localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout,clearTimeout,AbortController,hav};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
vm.runInContext('PRE='+fs.readFileSync(path.join(__dirname,'..','..','web','perfiles-adif.json'),'utf8'),ctx);
// Ancho simulado para la prueba si el fichero aún no lo tiene: 0xx = UIC, 74x-79x = métrico, resto = ibérico
vm.runInContext(`Object.values(PRE.lines).forEach(function(l){var n=+l.ref;var g=/^0/.test(l.ref)?'U':(n>=740&&n<=799?'M':'I');function f(p){p.forEach(function(r){if(!r[6])r[6]=g})}f(l.p);(l.ramales||[]).forEach(function(b){f(b.p)})})`,ctx);
let ok=0,bad=0;const T=(n,c,i)=>{if(c)ok++;else{bad++;console.log('FALLA',n,i===undefined?'':JSON.stringify(i))}};
let t=Date.now();const G=ctx.buildRouteGraph();console.log('grafo',Date.now()-t,'ms; vías',G.tracks.length,'estaciones',G.list.length);
const S=q=>(ctx.searchStations(G,q,3)[0]||{}).label;
for(const [q,re] of [['lerida','Lleida'],['valencia nord','Estació del Nord'],['Valencia','Val'],['bcn sants','Barcelona.*Sants'],['figueras','Figueres'],['castellon','Castell'],['alcala hen','Alcalá de Henares'],['estacion del norte','Nord'],['VALLADOLID campo','Valladolid'],['sagunto','Sagunt'],['hendaya','Hendaia'],['cordoba','Córdoba']])
  T('busca «'+q+'»',new RegExp(re).test(S(q)||''),S(q));
T('vacío no rompe',ctx.searchStations(G,'',5).length===0);
const st=n=>{const r=ctx.routeStation(G,n);if(!r)throw new Error('no encuentro '+n);return r.node};
function opts(a,b,g,vias){const seq=[st(a)].concat((vias||[]).map(st)).concat([st(b)]);const o=ctx.routeOptions(G,seq,g||'any');o.forEach(x=>x.prof=ctx.routeProfile(G,x.legs,[a,b]));return o}
for(const [a,b,g] of [['Madrid-Chamartín','Valladolid-Campo Grande'],['Madrid-Chamartín','Valladolid-Campo Grande','I'],['Madrid-Chamartín','Valladolid-Campo Grande','U'],['Sagunt','Zaragoza-Delicias'],['Ávila','Hendaia'],['Santander','Oviedo'],['Santander','Bilbao'],['Ourense','Vigo']]){
  let o;try{o=opts(a,b,g)}catch(e){console.log(a,'→',b,e.message);continue}
  console.log(a,'→',b,'['+(g||'any')+']:',o.length?o.map(x=>x.prof.km.toFixed(1)+' km '+x.prof.legs.map(l=>l.ref+(l.ancho?'('+l.ancho+')':'')).join('→')).join('  ||  '):'SIN CAMINO');
}
const mv=opts('Madrid-Chamartín','Valladolid-Campo Grande');
T('Madrid→Valladolid: 2 opciones o más',mv.length>=2,mv.length);
const mi=opts('Madrid-Chamartín','Valladolid-Campo Grande','I');T('solo ibérico usa la 100',mi.length&&mi[0].prof.legs.every(l=>l.ref!=='080'),mi[0]&&mi[0].prof.legs);
const mu=opts('Madrid-Chamartín','Valladolid-Campo Grande','U');T('solo UIC usa la 080',mu.length&&mu[0].prof.legs.some(l=>l.ref==='080'),mu[0]&&mu[0].prof.legs);
const vv=opts('Madrid-Chamartín','Valladolid-Campo Grande','any',['Ávila']);T('pasando por Ávila',vv.length&&vv[0].prof.st.some(s=>s[0]==='Ávila'),vv[0]&&vv[0].prof.legs);
const fe=opts('Santander','Bilbao La Concordia','any');T('FEVE no se mezcla',!fe.length||fe.every(x=>x.prof.legs.every(l=>/^7[4-9]\d$/.test(l.ref))),fe.map(x=>x.prof.legs.map(l=>l.ref)));
const fm=opts('Santander','Madrid-Chamartín','M');T('métrico no llega a Madrid',fm.length===0,fm.length);
for(const o of mv){let mono=true;for(let i=1;i<o.prof.p.length;i++)if(o.prof.p[i][0]<o.prof.p[i-1][0])mono=false;T('km crecientes',mono)}
console.log('OK',ok,'FALLOS',bad);
