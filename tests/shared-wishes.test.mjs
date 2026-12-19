import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from '../worker/api.mjs';
const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0000_wishes_test.sql',import.meta.url),'utf8'));
db.exec(readFileSync(new URL('../drizzle/0001_wishes.sql',import.meta.url),'utf8'));
const env={DB:{prepare(sql){const stmt=db.prepare(sql);return {all:async()=>({results:stmt.all()}),bind(...params){return {run:async()=>stmt.run(...params),first:async()=>stmt.get(...params)}}}}}};
const get=()=>api(new Request('https://test.example/api/wishes'),env);
const post=(body,origin='https://test.example')=>api(new Request('https://test.example/api/wishes',{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(body)}),env);
test('shared database preserves wishes across requests and prevents duplicate retries',async()=>{const before=await (await get()).json(); assert.equal(before.count,0);const data={id:crypto.randomUUID(),name:'  Test  ',message:'  Buon Natale!  ',color:'gold',consent:true,website:''};const result=await post(data);assert.equal(result.status,201);const wish=(await result.json()).wish;assert.equal(wish.name,'Test');assert.equal(wish.message,'Buon Natale!');assert.equal((await post(data)).status,201);const next=await (await get()).json();assert.equal(next.count,1);assert.deepEqual(next.wishes,[wish]);assert.equal((await post({...data,message:'different'})).status,409);});
test('server validates user input and cross origin requests',async()=>{const sample={id:crypto.randomUUID(),name:'Test',message:'Test',color:'cyan',consent:true,website:''};for(const invalid of [{name:''},{message:'x'.repeat(201)},{consent:false},{color:'bad'},{website:'bot'},{id:'invalid'}])assert.equal((await post({...sample,...invalid})).status,400);assert.equal((await post(sample,'https://other.example')).status,403);assert.equal((await get()).status,200);});
test('all twelve glazes survive a round trip',async()=>{
 const palette=['cyan','gold','rose','silver','violet','emerald','lagoon','plum','coral','copper','pearl','midnight'];
 for(const color of palette){
   const req={id:crypto.randomUUID(),name:'Prova',message:'Auguri',color,consent:true};
   assert.equal((await post(req)).status,201);
   assert.equal((await (await get()).json()).wishes.find(w=>w.id===req.id).color,color)
 }
})
test('previous public messages remain readable and retries cannot duplicate or overwrite them',async()=>{
 const id=crypto.randomUUID();
 const legacy={id,name:'Albero',message:'Auguri!',color:'gold',consent:true};
 db.prepare('INSERT INTO wishes_test(id,name,message,color) VALUES(?,?,?,?)').run(id,legacy.name,legacy.message,legacy.color);
 const before=await (await get()).json();
 assert.equal(before.wishes.filter(row=>row.id===id).length,1);
 assert.equal((await post(legacy)).status,201);
 assert.equal((await post({...legacy,color:'plum'})).status,409);
 assert.equal((await (await get()).json()).count,before.count);
 assert.equal(db.prepare('SELECT count(*) AS n FROM wishes WHERE id=?').get(id).n,0);
});
