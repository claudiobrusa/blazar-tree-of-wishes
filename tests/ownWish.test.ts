import test from 'node:test';
import assert from 'node:assert/strict';
import { readOwnWish, rememberOwnWish } from '../src/ownWish.ts';

const memory=()=>{const data=new Map<string,string>();return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)}}};

test('senza augurio salvato restituisce una stringa vuota',()=>{
  assert.equal(readOwnWish(memory()),'');
  assert.equal(readOwnWish(undefined),'');
});
test('ricorda l’augurio inviato',()=>{
  const s=memory();rememberOwnWish('abc',s);
  assert.equal(readOwnWish(s),'abc');
});
test('non si rompe se lo storage è bloccato',()=>{
  const broken={getItem:()=>{throw new Error('blocked')},setItem:()=>{throw new Error('blocked')}};
  assert.doesNotThrow(()=>rememberOwnWish('abc',broken));
  assert.equal(readOwnWish(broken),'');
});
