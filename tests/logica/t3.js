const vm=require('vm'),fs=require('fs');
const ctx={console:{warn(){},log(){}},Promise,Math,JSON,String,Array,Float64Array,Int32Array,Object,isFinite,parseInt,parseFloat,URLSearchParams,
 fetch:()=>Promise.reject(new Error('x')),location:{search:''},document:{getElementById:()=>null},localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout,activeTimeouts:[],
 hav:(a1,o1,a2,o2)=>{var R=6371000,r=Math.PI/180,d1=r*(a2-a1),d2=r*(o2-o1);var a=Math.sin(d1/2)**2+Math.cos(r*a1)*Math.cos(r*a2)*Math.sin(d2/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
let ok=0,bad=0;const T=(n,c,i)=>{c?ok++:(bad++,console.error('FALLA',n,i||''))};
const maxG=p=>{let m=0;for(let i=0;i<p.length-1;i++){const dd=(p[i+1][0]-p[i][0])*1000;if(dd>0)m=Math.max(m,Math.abs(p[i+1][1]-p[i][1])/dd*1000)}return m};
// 1. túnel corto (200 m, sin puntos dentro) con boca en ladera (+40 m), paso 500 m, rasante plana a 300 m
const p=[];for(let km=0;km<=10;km+=0.5)p.push([+km.toFixed(3),300,0,0,'',100]);
p.splice(11,0,[5.1,340,0,0,'t',100]);p.splice(12,0,[5.3,338,0,0,'',100]); // boca de entrada y de salida
p.sort((a,b)=>a[0]-b[0]);
const prof={ref:'999',name:'x',km:10,p:p,st:[['A',0,300,0,0,null],['B',10,300,0,0,null]]};
ctx.repairProfile(prof);
T('pico de boca de túnel corto eliminado',Math.max(...prof.p.map(r=>r[1]))<=301,prof.p.map(r=>r[0]+':'+r[1]).join(' '));
// 2. rampa de 40 ‰ durante 2 km entre llanos
const q=[];for(let km=0;km<=10;km+=0.25){const a=km<4?100:(km<6?100+(km-4)*40:180);q.push([+km.toFixed(3),Math.round(a),0,0,'',0])}
const pr2={ref:'998',name:'y',km:10,p:q,st:[]};ctx.repairProfile(pr2);
T('rampa limitada a 30 ‰',maxG(pr2.p)<=31,maxG(pr2.p));
T('rampa: extremos casi iguales',Math.abs(pr2.p[0][1]-100)<=1&&Math.abs(pr2.p[pr2.p.length-1][1]-180)<=1,[pr2.p[0][1],pr2.p.at(-1)[1]]);
T('informa puntos ajustados',pr2.ajustados>0&&pr2.chk&&pr2.chk.ajustados>0);
// 3. perfil correcto: no se toca
const r3=[];for(let km=0;km<=10;km+=0.5)r3.push([km,200+km*10,0,0,'',0]);const c3=JSON.stringify(r3);
const pr3={ref:'1',name:'z',km:10,p:JSON.parse(c3),st:[]};ctx.repairProfile(pr3);
T('perfil válido (10 ‰) sin cambios',JSON.stringify(pr3.p)===c3&&pr3.ajustados===0);
// 4. no repara dos veces
const before=JSON.stringify(pr2.p);ctx.repairProfile(pr2);T('idempotente',JSON.stringify(pr2.p)===before);
console.log('OK',ok,'FALLOS',bad);
