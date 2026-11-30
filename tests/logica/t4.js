const vm=require('vm'),fs=require('fs');
const ctx={console:{warn(){},log(){}},Promise,Math,JSON,String,Array,Float64Array,Int32Array,Object,isFinite,parseInt,parseFloat,URLSearchParams,
 fetch:()=>Promise.reject(new Error('x')),location:{search:''},document:{getElementById:()=>null},localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout,activeTimeouts:[],
 hav:(a1,o1,a2,o2)=>{var R=6371000,r=Math.PI/180,d1=r*(a2-a1),d2=r*(o2-o1);var a=Math.sin(d1/2)**2+Math.cos(r*a1)*Math.cos(r*a2)*Math.sin(d2/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
if(process.argv[3]&&fs.readFileSync(process.argv[3],'utf8').trim())vm.runInContext(fs.readFileSync(process.argv[3],'utf8'),ctx);
vm.runInContext('PRE='+fs.readFileSync(require('path').join(__dirname,'..','..','web','perfiles-adif.json'),'utf8'),ctx);
let t=Date.now();const G=ctx.buildRouteGraph();console.log('grafo',Date.now()-t,'ms; nudos',G.nodes.length,'estaciones',G.list.length);
const pairs=[['Madrid-Chamartín-Clara Campoamor','Hendaia'],['València - Estació del Nord','Cambrils'],['Sagunt','Zaragoza-Delicias'],['Ávila','Valladolid-Campo Grande'],['Alcázar de San Juan','Málaga María Zambrano'],['Bobadilla','Algeciras'],['Zaragoza-Miraflores','Huesca'],['Barcelona-El Clot','Cerbère'],['Huelva','Mérida'],['Santander','Bilbao La Concordia'],['Córdoba','Granada'],['Barcelona - Sants','Lleida-Pirineus'],['Cartagena','Los Nietos'],['Valencia','Madrid'],['Medina del Campo','León'],['Tarragona','Lleida-Pirineus']];
for(const [a,b] of pairs){const A=ctx.routeStation(G,a),B=ctx.routeStation(G,b);if(!A||!B){console.log('NO ENCUENTRO',a,!!A,b,!!B);continue}
 t=Date.now();const legs=ctx.routePath(G,A.node,B.node);if(!legs){console.log(a,'→',b,': SIN CAMINO');continue}
 const pr=ctx.routeProfile(G,legs,A.label,B.label);let bad=0;for(let i=1;i<pr.p.length;i++)if(pr.p[i][0]<pr.p[i-1][0])bad++;
 let jump=0;for(let i=1;i<pr.p.length;i++){const d=ctx.hav(pr.p[i-1][2],pr.p[i-1][3],pr.p[i][2],pr.p[i][3]);const dk=(pr.p[i][0]-pr.p[i-1][0])*1000;if(d-dk>400)jump++}
 console.log(a,'→',b,':',pr.km.toFixed(1),'km',(Date.now()-t)+'ms','etapas',pr.legs.map(l=>l.ref+'['+l.km0+'-'+l.km1+']').join(' + '),'| est',pr.st.length,'| alt',pr.p[0][1],'→',pr.p.at(-1)[1],'| km no crecientes',bad,'saltos',jump,'| pend',pr.chk.pendMax);}
