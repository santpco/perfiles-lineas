const vm=require('vm'),fs=require('fs');
const code=fs.readFileSync(process.argv[2],'utf8');
let calls=[];
const resp=(body)=>Promise.resolve({ok:true,status:200,text:()=>Promise.resolve(JSON.stringify(body))});
const ctx={console:{warn(){},log:console.log},Promise,Math,JSON,String,Array,Object,URLSearchParams,location:{search:''},document:{getElementById:()=>null},localStorage:{getItem:()=>null,setItem:()=>{}},setTimeout,clearTimeout,AbortController,
 fetch:(ep)=>{calls.push(ep);return calls.length===1?resp({elements:[],remark:'runtime error: Query timed out in "query" at line 1 after 69 seconds.'}):resp({elements:[{type:'way',id:1}]})}};
vm.createContext(ctx);vm.runInContext(code,ctx);
setTimeout(()=>{calls=[];ctx.opQuery('x').then(j=>{console.log(calls.length===2&&j.elements.length===1?'OK: pasa al segundo servidor':'FALLA',calls.length)})},50);
