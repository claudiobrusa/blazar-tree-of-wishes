import { readFile } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { chromium, devices } from 'playwright';
import { createServer } from 'vite';

const backend='https://blazar-test.invalid';
process.env.VITE_SUPABASE_URL=backend;
process.env.VITE_SUPABASE_PUBLISHABLE_KEY='sb_publishable_fake_dev';
const admin='9ccf4613-a6d1-4f07-a326-92306e601016';
const testAccess='test-access-token';
const token=randomBytes(32).toString('hex');
const hash=createHash('sha256').update(token).digest('hex');
const errors=[];
const db=new PGlite();
const server=await createServer({server:{host:'127.0.0.1',port:0},configFile:'vite.config.ts'});
let browser;
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
    $$;
    insert into auth.users(id) values ('${admin}');
  `);
  await db.exec(await readFile(new URL('../supabase/migrations/202612110001_tree_of_wishes.sql',import.meta.url),'utf8'));
  await db.query('insert into tree_private.admins values($1)',[admin]);
  await db.exec("update tree_private.beneficiaries set enabled=true where id='medacta'; update tree_private.campaign set accepting=true, closes_at=now()+interval '1 day';");
  await db.query("insert into tree_private.invites(token_hash,batch) values (decode($1,'hex'),gen_random_uuid())",[hash]);
  await server.listen();
  const base=server.resolvedUrls.local[0]??server.resolvedUrls.network[0];
  browser=await chromium.launch({
    executablePath:process.env.BLAZAR_TEST_CHROMIUM||undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
  });
  const a=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  const m=await browser.newContext({...devices['Pixel 7'],reducedMotion:'reduce'});
  const calls={
    public_tree:['select public.public_tree() as result',()=>[]],
    lookup_invite:['select public.lookup_invite($1) as result',p=>[p.token]],
    submit_wish:['select public.submit_wish($1,$2::jsonb) as result',p=>[p.token,JSON.stringify(p.submission)]],
    admin_overview:['select public.admin_overview() as result',()=>[]],
    admin_moderate:['select public.admin_moderate($1,$2) as result',p=>[p.wish_id,p.decision]],
    admin_register_invites:['select public.admin_register_invites($1::jsonb) as result',p=>[JSON.stringify(p.hashes)]]
  };
  async function attach(context){
    await context.route(backend+'/**',async route=>{
      const r=route.request(), url=new URL(r.url());
      const post=r.postDataJSON()??{};
      const send=(json,status=200)=>route.fulfill({status,json,headers:{'access-control-allow-origin':'*'}});
      if(url.pathname==='/auth/v1/token'){
        return post.password==='development-only'?send({access_token:testAccess}):send({message:'invalid_login'},400);
      }
      if(url.pathname==='/auth/v1/logout')return send({});
      const handler=calls[url.pathname.split('/').pop()];
      if(!handler)return send({message:'missing_fixture'},404);
      const authenticated=r.headers().authorization==='Bearer '+testAccess;
      try{
        const result=await db.transaction(async tx=>{
          await tx.exec(authenticated?'set local role authenticated':'set local role anon');
          if(authenticated)await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[admin]);
          return (await tx.query(handler[0],handler[1](post))).rows[0].result;
        });
        return send(result);
      }catch(e){return send({message:e.message},400);}
    });
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    return page;
  }
  const customer=await attach(m), second=await attach(a), adminPage=await attach(a);
  const adminButton=(name)=>adminPage.getByRole('button',{name,exact:true});
  await customer.goto(base+'#invite='+token);
  await customer.locator('[data-render="3d"]').waitFor({timeout:20000});
  assert.equal(await customer.evaluate(()=>document.documentElement.scrollWidth===window.innerWidth),true);
  assert.equal(await customer.locator('.tree-host canvas').count(),1);
  await customer.getByRole('button',{name:'Ruota a sinistra'}).tap();
  await customer.getByRole('button',{name:'Aggiungi il tuo augurio'}).tap();
  const modal=customer.getByRole('dialog');
  await modal.getByRole('textbox',{name:'Nome o pseudonimo',exact:true}).fill('Cliente di collaudo');
  await modal.getByRole('textbox',{name:/Il tuo augurio/}).fill('Una luce per ogni bambino.');
  await modal.getByText('Ciano',{exact:true}).tap();
  await modal.getByRole('combobox',{name:'Beneficiario'}).selectOption('medacta');
  await modal.getByRole('checkbox').check();
  await modal.getByRole('button',{name:'Accendi la tua pallina'}).tap();
  await modal.getByText(/anteprima personale/).waitFor();
  await customer.reload();
  await customer.getByRole('button',{name:'Ritrova il tuo augurio'}).waitFor();
  await second.goto(base);
  assert.equal(await second.getByRole('button',{name:/Cliente di collaudo/}).count(),0);
  await adminPage.goto(base+'?admin=1');
  await adminPage.getByLabel('Email',{exact:true}).fill('test@blazar.invalid');
  await adminPage.getByLabel('Password',{exact:true}).fill('development-only');
  await adminButton('Accedi').click();
  await adminButton('Approva').click();
  await adminPage.getByText('Augurio approvato.',{exact:true}).waitFor();
  await second.reload();
  await second.getByRole('button',{name:/Cliente di collaudo/}).waitFor();
  await second.getByRole('button',{name:/Cliente di collaudo/}).press('Enter');
  await second.getByRole('dialog').getByText('«Una luce per ogni bambino.»',{exact:true}).waitFor();
  await second.keyboard.press('Escape');
  assert.equal(await second.getByRole('dialog').count(),0);
  await adminPage.getByLabel('Numero di inviti').fill('2');
  await adminButton('Genera link personali').click();
  const csvButton=adminButton('Scarica CSV · 2 inviti');
  await csvButton.waitFor();
  const [download]=await Promise.all([adminPage.waitForEvent('download'),csvButton.click()]);
  assert.equal(download.suggestedFilename(),'blazar-inviti.csv');
  const csvData=await readFile(await download.path(),'utf8');
  assert.equal((csvData.match(/#invite=[a-f0-9]{64}/g)??[]).length,2);

  const fallback=await m.newPage();
  await fallback.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:original.call(this,type,...args);
    };
  });
  await fallback.goto(base+'?demo=1');
  await fallback.locator('[data-render="still"]').waitFor();
  assert.ok(await fallback.locator('.scene-still').evaluate(img=>img.complete&&img.naturalWidth>0));
  await fallback.getByRole('button',{name:'Switch to English'}).tap();
  await fallback.getByRole('heading',{name:'One wish, one bauble, one gift.'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Browser QA passed: mobile Chromium WebGL and fallback, keyboard, demo language, live UI + test PostgreSQL, moderation and CSV download.');
}finally{
  await browser?.close();
  await server.close();
  await db.close();
}
