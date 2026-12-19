// Local QA only. This file is excluded from the deployable Worker.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,statSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../drizzle/0000_wishes_test.sql',import.meta.url),'utf8'));
db.exec(readFileSync(new URL('../drizzle/0001_wishes.sql',import.meta.url),'utf8'));
const env={DB:{prepare(sql){
  const stmt=db.prepare(sql);return {all:async()=>({results:stmt.all()}),bind(...params){
    return {run:async()=>stmt.run(...params),first:async()=>stmt.get(...params)}
  }}
}}};
const flag=(name)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:null;
const port=Number(flag('--port'))||Number(process.env.PORT)||5173;
if(!existsSync('dist/server/index.js'))execFileSync('npm',['run','build'],{stdio:'inherit'});
const previewControls='<div style="z-index:90;position:fixed;bottom:1px;left:45%;display:flex;gap:8px;font:11px system-ui;color:#fff;background:#011635;padding:2px"><a style="color:inherit" href="/preview-390">390 × 844</a><a style="color:inherit" href="/preview-320">320 × 590</a><a style="color:inherit" href="/preview-740">740 × 380</a></div>';
createServer(async(req,res)=>{
  try{
    const preview=req.url.match(/^\/preview-(390|320|740)$/);
    if(preview){
      const size={390:[390,844],320:[320,590],740:[740,380]}[preview[1]];
      res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
      res.end('<body style="background:#222;display:grid;place-items:center;margin:0"><iframe src="/?framed" title="Telefono" style="border:0" width="'+size[0]+'" height="'+size[1]+'"></iframe><a style="color:white" href="/">Desktop</a></body>');return;
    }
    const {default:worker}=await import('../dist/server/index.js?'+statSync('dist/server/index.js').mtimeMs);
    let body='';for await(const chunk of req)body+=chunk;
    const url='http://'+req.headers.host+req.url;
    const response=await worker.fetch(new Request(url,{method:req.method,headers:{'content-type':req.headers['content-type']||'application/json',origin:'http://'+req.headers.host},body:['GET','HEAD'].includes(req.method)?undefined:body}),env);
    res.writeHead(response.status,{...Object.fromEntries(response.headers),'cache-control':'no-store'});
    if(req.url==='/')res.end((await response.text()).replace('</body>',previewControls+'</body>'));
    else res.end(Buffer.from(await response.arrayBuffer()))
  }catch(e){res.writeHead(500);res.end(e.message)}
}).listen(port,flag('--host')||'127.0.0.1',()=>console.log('Preview running on port '+port));
