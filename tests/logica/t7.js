// Ramales y ancho de vía en buildLinePath / sampleLine (datos inventados)
const vm=require('vm'),fs=require('fs');
const el={hidden:true,addEventListener(){},classList:{toggle(){}},setAttribute(){},children:[],value:''};
const ctx={console:{warn(){},log(){}},Promise,Math,JSON,String,Array,Float64Array,Int32Array,Uint8Array,Object,isFinite,parseInt,parseFloat,URLSearchParams,fetch:()=>Promise.reject(1),location:{search:''},
 document:{getElementById:()=>null,querySelectorAll:()=>[],addEventListener(){},createElement:()=>el,body:{appendChild(){}}},window:{addEventListener(){}},localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout,clearTimeout,AbortController,
 hav:(a1,o1,a2,o2)=>{var R=6371000,r=Math.PI/180,d1=r*(a2-a1),d2=r*(o2-o1);var a=Math.sin(d1/2)**2+Math.cos(r*a1)*Math.cos(r*a2)*Math.sin(d2/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
let ok=0,bad=0;const T=(n,c,i)=>{if(c)ok++;else{bad++;console.log('FALLA',n,JSON.stringify(i))}};
const line=(lat0,lon0,lat1,lon1,n,tags)=>({type:'way',tags:Object.assign({railway:'rail'},tags||{}),geometry:Array.from({length:n+1},(_,i)=>({lat:lat0+(lat1-lat0)*i/n,lon:lon0+(lon1-lon0)*i/n}))});
// principal 20 km E-O con doble vía a 8 m (ibérico), ramal de 3 km hacia el norte (UIC) en el km 10, y un apartadero de 400 m
const dlat=8/111000;
const ways=[line(40,-4,40,-3.765,40,{gauge:'1668'}),line(40+dlat,-4,40+dlat,-3.765,40,{gauge:'1668'}),line(40,-3.8825,40.027,-3.8825,10,{gauge:'1435'}),line(40,-3.9,40.0036,-3.9,4,{gauge:'1668'})];
let t=Date.now();const b=ctx.buildLinePath(ways,{branches:true});console.log('trazado',Date.now()-t,'ms');
T('principal ~20 km',Math.abs(b.lengthM-20000)<300,b.lengthM);
T('un ramal (el de 3 km; la doble vía y el apartadero de 400 m no)',b.branches.length===1&&Math.abs(b.branches[0][b.branches[0].length-1].d-3000)<200,b.branches.map(x=>x[x.length-1].d));
const s=ctx.sampleLine(b.path,500);T('ancho ibérico en el principal',s.slice(0,-1).every(x=>x.a==='I'),s.map(x=>x.a).join(''));
const sb=ctx.sampleLine(b.branches[0],500);T('ancho UIC en el ramal',sb.slice(1,-1).every(x=>x.a==='U'),sb.map(x=>x.a).join(''));
T('gaugeOf',ctx.gaugeOf({gauge:'1668;1435'})==='X'&&ctx.gaugeOf({gauge:'1000'})==='M'&&ctx.gaugeOf({})==='',0);
T('excluye FGC y metro',ctx.excludedNet({operator:'FGC'})&&ctx.excludedNet({railway:'subway'})&&ctx.excludedNet({network:'Metro de Madrid'})&&!ctx.excludedNet({operator:'Adif'}),0);
// red grande: 300 km con 60 espuelas de 1,5 km → rápido
const big=[line(40,-6,40,-2.5,700,{gauge:'1668'})];for(let i=0;i<60;i++){const lo=-6+i*0.055;big.push(line(40,lo,40.0135,lo,4,{gauge:'1668'}))}
t=Date.now();const bb=ctx.buildLinePath(big,{branches:true});const ms=Date.now()-t;
T('red grande en menos de 8 s',ms<8000,ms);T('ramales de la red grande (máx. 30)',bb.branches.length>=25&&bb.branches.length<=30,bb.branches.length);
console.log('red grande',ms,'ms,',bb.branches.length,'ramales');
console.log('OK',ok,'FALLOS',bad);
