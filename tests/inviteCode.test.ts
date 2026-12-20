import test from 'node:test';
import assert from 'node:assert/strict';
import { takeInviteCode, withoutCode } from '../src/inviteCode.ts';
const memory=()=>{const data=new Map<string,string>();return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)}}};
test('il codice del link viene ricordato e tolto dall’indirizzo',()=>{
  const m=memory();
  assert.equal(takeInviteCode('?nome=Anna&c=ABCDEFGH234567',m),'ABCDEFGH234567');
  assert.equal(takeInviteCode('?nome=Anna',m),'ABCDEFGH234567');
  assert.equal(takeInviteCode('?c=<script>',memory()),'');
  assert.equal(withoutCode('https://x.it/?nome=Anna&c=ABCDEFGH234567'),'/?nome=Anna');
  assert.equal(withoutCode('https://x.it/?c=ABCDEFGH234567'),'/');
});
