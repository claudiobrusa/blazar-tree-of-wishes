import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { csv,makeInvitations } from '../src/invitations.ts';
import { demoCharities,normalize,seedWishes,summarizeDemo,type Submission } from '../src/model.ts';

const sample:Submission={name:' Marta ',company:' ',message:' Buon Natale! ',charity:'medacta',color:'gold',consent:true,website:''};
test('demo separates CHF/EUR and never records payments',()=>{
  const original=summarizeDemo(seedWishes);
  assert.deepEqual(original.totals.map(({currency,pledged,paid})=>[currency,pledged,paid]),[['CHF',2000,0],['EUR',1500,0]]);
  const next=summarizeDemo([...seedWishes,{...sample,id:'test'}]);
  assert.equal(next.count,original.count+1);
  assert.equal(next.totals[0].pledged,2500);
});
test('form trims, validates names and enforces consent, character count and honeypot',()=>{
  assert.equal(normalize(sample,demoCharities).name,'Marta');
  for(const override of [{name:' '},{message:'x'.repeat(201)},{consent:false},{website:'bot'},{charity:'missing'}]){
    assert.throws(()=>normalize({...sample,...override},demoCharities),/invalid/);
  }
  assert.equal(normalize({...sample,message:'x'.repeat(200)},demoCharities).message.length,200);
});
test('bulk invitation fragments are random and only hashes are passed to storage',async()=>{
  const items=await makeInvitations(500,'https://christmas.blazar.group/');
  assert.equal(new Set(items.map(x=>x.link)).size,500);
  for(const item of items){
    const url=new URL(item.link),token=new URLSearchParams(url.hash.slice(1)).get('invite')!;
    assert.match(token,/^[a-f0-9]{64}$/);
    assert.equal(url.search,'');
    assert.equal(item.hash,createHash('sha256').update(token).digest('hex'));
    assert.notEqual(item.hash,token);
  }
  await assert.rejects(makeInvitations(501,'https://example.test/'),/invalid/);
});
test('CSV preserves quotation marks and neutralizes spreadsheet formulas',()=>{
  assert.equal(csv([['"ciao", bello','=1+1','https://example.test/#invite=abc'],['\ttext','ok',3]]),
    '\uFEFF"""ciao"", bello","\'=1+1","https://example.test/#invite=abc"\r\n"\'\ttext","ok","3"\r\n');
});
