import { readFile } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db=new PGlite();
const admin='9ccf4613-a6d1-4f07-a326-92306e601016', stranger='3aecbbfe-d50e-4454-aeea-14b138fbfab0';
type Json=Record<string,any>;
const val=async<T=Json>(sql:string,params:unknown[]=[]) => (await db.query<{v:T}>(sql,params)).rows[0]?.v;
async function role(name:'anon'|'authenticated'|'postgres',id=''){
  await db.exec(`set role ${name};`);
  await val("select set_config('request.jwt.claim.sub',$1,false) v",[id]);
}
const publicTree=()=>val('select public.public_tree() v');
const overview=()=>val('select public.admin_overview() v');
const invite=()=>randomBytes(32).toString('hex');
const hash=(token:string)=>createHash('sha256').update(token).digest('hex');
const submit=(token:string,patch:Json={})=>val('select public.submit_wish($1,$2::jsonb) v',[
  token, JSON.stringify({name:'Tester',company:'',message:'Buon Natale!',charity:'medacta',color:'gold',consent:true,website:'',...patch})
]);
const lookup=(token:string)=>val('select public.lookup_invite($1) v',[token]);
const moderate=(id:string,state:string)=>val('select public.admin_moderate($1,$2) v',[id,state]);

test('campaign database permissions, invite lifecycle, moderation, donations and retention',async t=>{
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $$;`);
  await db.exec(await readFile(new URL('../supabase/migrations/202612110001_tree_of_wishes.sql',import.meta.url),'utf8'));
  await db.query('insert into auth.users(id) values($1),($2)',[admin,stranger]);
  await db.query('insert into tree_private.admins(user_id) values($1)',[admin]);
  const codes=Array.from({length:5},invite);
  let group:string;
  let swiss:string,italian:string,rejected:string;
  await t.test('public defaults closed and private table access is blocked',async ()=>{
    await role('anon');
    assert.deepEqual((await publicTree()).charities,[]);
    assert.equal((await publicTree()).open,false);
    await assert.rejects(val('select token_hash v from tree_private.invites'),/permission denied/);
    await assert.rejects(overview(),/permission denied/);
    await assert.rejects(submit(codes[0]),/closed/);
    await role('authenticated',stranger);
    await assert.rejects(overview(),/forbidden/);
  });
  await t.test('admin configures approved beneficiaries, controls invitation capacity and marks email handoff',async ()=>{
    await role('authenticated',admin);
    for(const [id,name,currency] of [['medacta','Medacta','CHF'],['abio','ABIO','EUR']]){
      await val('select public.admin_beneficiary($1::jsonb) v',[JSON.stringify({id,name,currency,amount:500,enabled:true})]);
    }
    await val("select public.admin_configure(now()+interval '1 day',30,true,5,'privacy@example.test') v");
    group=(await val<string>('select public.admin_register_invites($1::jsonb) v',[JSON.stringify(codes.map(hash))]))!;
    assert.equal((await overview()).counts.generated,5);
    await assert.rejects(val('select public.admin_register_invites($1::jsonb) v',[JSON.stringify([hash(invite())])]),/invite_limit/);
    assert.equal(await val('select public.admin_mark_sent($1) v',[group]),5);
    assert.equal(await val('select public.admin_mark_sent($1) v',[group]),0);
  });
  await t.test('public submit rejects invalid, duplicate, bot and unconsented entries',async ()=>{
    await role('anon');
    assert.equal((await lookup(codes[0])).valid,true);
    assert.equal((await lookup(invite())).valid,false);
    await assert.rejects(submit(invite()),/invalid_invite/);
    for(const invalid of [{name:'\t'},{charity:'unknown'},{message:'x'.repeat(201)},{color:'red'},{consent:false},{website:'bot'}]){
      await assert.rejects(submit(codes[0],invalid),/invalid/);
    }
    const concurrent=await Promise.allSettled([submit(codes[0]),submit(codes[0])]);
    assert.equal(concurrent.filter(x=>x.status==='fulfilled').length,1);
    assert.match(String(concurrent.find(x=>x.status==='rejected')?.reason),/already_used/);
    await assert.rejects(submit(codes[0]),/already_used/);
    const own=(await lookup(codes[0])).wish;
    assert.equal(own.status,'pending');swiss=own.id;
    italian=(await submit(codes[1],{charity:'abio'})).id;
    rejected=(await submit(codes[2])).id;
    assert.equal((await publicTree()).count,0);
    assert.ok((await publicTree()).totals.every((row:Json)=>row.pledged===0));
  });
  await t.test('approval creates one pledge at the original rate and publishes only approved wishes',async ()=>{
    await role('authenticated',admin);
    await val('select public.admin_beneficiary($1::jsonb) v',[JSON.stringify({id:'medacta',name:'Medacta',currency:'CHF',amount:750,enabled:true})]);
    await moderate(swiss,'approved');await moderate(swiss,'approved');await moderate(italian,'approved');await moderate(rejected,'rejected');
    await assert.rejects(moderate(rejected,'approved'),/invalid_transition/);
    const stats=(await overview()).counts;
    assert.deepEqual(stats,{generated:5,sent:5,received:3,approved:2,participated_sent:3});
    await role('anon');
    const tree=await publicTree();
    assert.equal(tree.count,2);
    assert.deepEqual(tree.totals.map((x:Json)=>[x.currency,x.pledged,x.paid]),[['EUR',500,0],['CHF',500,0]]);
    assert.ok(tree.wishes.every((w:Json)=>!('invite_id' in w||'amount' in w)));
    assert.equal((await lookup(codes[2])).wish.status,'rejected');
  });
  await t.test('payment is recorded separately, and removal preserves the prior pledge',async ()=>{
    await role('authenticated',admin);
    await val("select public.admin_record_payment('medacta','CHF',500,current_date,'BLZ-1') v");
    await assert.rejects(val("select public.admin_record_payment('medacta','CHF',500,current_date,'BLZ-1') v"),/duplicate_payment/);
    await assert.rejects(val("select public.admin_record_payment('medacta','EUR',500,current_date,'BLZ-2') v"),/invalid/);
    await moderate(swiss,'removed');
    await role('anon');
    const tree=await publicTree();
    assert.equal(tree.count,1);
    assert.deepEqual(tree.totals.find((row:Json)=>row.currency==='CHF'),{charity:'medacta',currency:'CHF',paid:500,pledged:500});
    assert.deepEqual((await lookup(codes[0])).wish,{id:swiss,status:'removed'});
    await assert.rejects(submit(codes[0]),/already_used/);
  });
  await t.test('closure blocks unused invitations and scheduled retention purges only content',async ()=>{
    await role('authenticated',admin);
    await val("select public.admin_configure(now()-interval '31 days',30,false,5,'privacy@example.test') v");
    await role('anon');
    await assert.rejects(submit(codes[3]),/closed/);
    await role('postgres');
    await db.exec("update tree_private.wishes set created_at=now()-interval '35 days'");
    await role('authenticated',admin);
    assert.equal(await val('select public.admin_purge_expired() v'),2);
    const tree=await publicTree();
    assert.equal(tree.count,0);
    assert.equal(tree.totals.find((r:Json)=>r.currency==='EUR').pledged,500);
  });
  await db.close();
});
