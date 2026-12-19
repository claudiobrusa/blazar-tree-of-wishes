import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from '../worker/api.mjs';
const db=new DatabaseSync(':memory:');
for(const f of ['0000_wishes_test.sql','0001_wishes.sql'])db.exec(readFileSync(new URL('../drizzle/'+f,import.meta.url),'utf8'));
let reads=0;
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {all:async()=>{reads++;return {results:stmt.all()}},bind(...p){return {run:async()=>({meta:{changes:Number(stmt.run(...p).changes)}}),first:async()=>stmt.get(...p)}},first:async()=>stmt.get()}}}};
const store=new Map();
globalThis.caches={default:{match:async r=>store.get(r.url)?.clone(),put:async(r,res)=>{store.set(r.url,res)},delete:async r=>store.delete(r.url)}};
const get=()=>api(new Request('https://t.example/api/wishes'),env);
test('i visitori condividono la stessa copia e un nuovo augurio la rinnova',async()=>{
  await get();const second=await get();
  assert.equal(reads,1);assert.equal(second.headers.get('x-wishes-cache'),'hit');assert.equal(second.headers.get('cache-control'),'no-store');
  const res=await api(new Request('https://t.example/api/wishes',{method:'POST',headers:{'content-type':'application/json',origin:'https://t.example'},
    body:JSON.stringify({id:crypto.randomUUID(),name:'A',message:'B',color:'gold',consent:true})}),env);
  assert.equal(res.status,201);
  const after=await (await get()).json();
  assert.equal(after.count,1);assert.equal(reads,2);
  delete globalThis.caches;
});
