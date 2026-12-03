// Relleno de huecos: dos trozos de una línea separados 20 km se unen con vías sin número
const vm=require('vm'),fs=require('fs');
const ctx={console:{warn(){},log(){}},Promise,Math,JSON,String,Array,Float64Array,Int32Array,Uint8Array,Object,isFinite,parseInt,parseFloat,URLSearchParams,location:{search:''},
 document:{getElementById:()=>null,querySelectorAll:()=>[],addEventListener(){},createElement:()=>({addEventListener(){}}),body:{appendChild(){}}},window:{addEventListener(){}},localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout,clearTimeout,AbortController,
 hav:(a1,o1,a2,o2)=>{var R=6371000,r=Math.PI/180,d1=r*(a2-a1),d2=r*(o2-o1);var a=Math.sin(d1/2)**2+Math.cos(r*a1)*Math.cos(r*a2)*Math.sin(d2/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}};
let lastQ='',allQ=[];const line=(lat0,lon0,lat1,lon1,n,tags,id)=>({type:'way',id,tags:Object.assign({railway:'rail'},tags||{}),geometry:Array.from({length:n+1},(_,i)=>({lat:lat0+(lat1-lat0)*i/n,lon:lon0+(lon1-lon0)*i/n}))});
ctx.fetch=(u,o)=>{lastQ=decodeURIComponent(String(o.body));allQ.push(lastQ);return Promise.resolve({ok:true,status:200,text:()=>Promise.resolve(JSON.stringify({elements:[line(40,-3.5,40,-3.264,40,{gauge:'1668'},10),line(40,-3.5,40.1,-3.5,10,{gauge:'1435'},11)]}))})};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
let ok=0,bad=0;const T=(n,c,i)=>{if(c)ok++;else{bad++;console.log('FALLA',n,JSON.stringify(i))}};
const A=line(40,-4,40,-3.5,80,{gauge:'1668',ref:'200'},1),B=line(40,-3.264,40,-2.8,80,{gauge:'1668',ref:'200'},2);
const g=ctx.findGaps([A,B]);T('un hueco de ~20 km',g.length===1&&Math.abs(g[0].d-20000)<1500,g.map(x=>x.d));
ctx.fillGaps([A,B],{}).then(w=>{
  T('pide vías sin número',allQ.some(q=>q.includes('[!"ref"]')),allQ.length);
  T('añade la vía del mismo ancho y no la UIC',w.length===3&&w[2].id===10,w.map(x=>x.id));
  const b=ctx.buildLinePath(w,{});T('recorrido unido ~100 km',Math.abs(b.lengthM-100000)<2500,b.lengthM);
  T('sin huecos no consulta',ctx.findGaps([A]).length===0);
  console.log('OK',ok,'FALLOS',bad);
});
