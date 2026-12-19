import test from 'node:test';
import assert from 'node:assert/strict';
import {notifyMilestone, milestoneText} from '../worker/api.mjs';
const env={EVOLUTION_URL:'https://evo.example/',EVOLUTION_API_KEY:'k',EVOLUTION_INSTANCE:'linea uno',NOTIFY_NUMBER:'390000000000'};
test('avvisa solo ogni 10 auguri',async()=>{
  const calls=[];const send=async(u,o)=>{calls.push([u,o]);return {ok:true}};
  assert.equal(await notifyMilestone(env,9,send),false);
  assert.equal(await notifyMilestone(env,20,send),true);
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],'https://evo.example/message/sendText/linea%20uno');
  assert.equal(calls[0][1].headers.apikey,'k');
  assert.deepEqual(JSON.parse(calls[0][1].body),{number:'390000000000',text:milestoneText(20)});
});
test('senza configurazione non manda nulla',async()=>{
  let n=0;assert.equal(await notifyMilestone({},30,async()=>{n++;return {ok:true}}),false);assert.equal(n,0);
});
