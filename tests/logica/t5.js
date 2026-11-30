const vm=require('vm'),fs=require('fs');
const ctx={console:{warn(){},log(){}},Promise,Math,JSON,String,Array,Float64Array,Int32Array,Object,isFinite,parseInt,parseFloat,URLSearchParams,fetch:()=>Promise.reject(1),location:{search:''},document:{getElementById:()=>null},localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout,
 hav:(a1,o1,a2,o2)=>{var R=6371000,r=Math.PI/180,d1=r*(a2-a1),d2=r*(o2-o1);var a=Math.sin(d1/2)**2+Math.cos(r*a1)*Math.cos(r*a2)*Math.sin(d2/2)**2;return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a))}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);vm.runInContext(fs.readFileSync(process.argv[3],'utf8'),ctx);
vm.runInContext('PRE='+fs.readFileSync(require('path').join(__dirname,'..','..','web','perfiles-adif.json'),'utf8'),ctx);
const G=ctx.buildRouteGraph();
console.log(G.list.filter(s=>/c.rdoba|madrid|zaragoza|sevilla|valencia|val.ncia|barcelona/i.test(s.label)).map(s=>s.label+' ['+s.refs+']').join('\n'));
console.log('con (línea:',G.list.filter(s=>/\(línea/.test(s.label)).length);
