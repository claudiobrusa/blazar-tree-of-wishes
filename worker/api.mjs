const allowedColors = new Set(['gold','cyan','silver','violet','rose','emerald','lagoon','plum','coral','copper','pearl','midnight']);
const json=(payload,status=200)=>new Response(JSON.stringify(payload),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
// The previous public version accepted five colors. Keep its rows intact.
const allWishes = 'SELECT id,name,message,color,created_at FROM wishes_test UNION ALL SELECT id,name,message,color,created_at FROM wishes';
// Avviso WhatsApp (Evolution API) ogni 10 auguri. Indirizzo, linea e numero arrivano dalla configurazione del Worker,
// la chiave è un segreto (EVOLUTION_API_KEY): nulla di tutto questo sta nel repository.
export function milestoneText(total,site='https://wishtree.blazar.group',label="L'albero degli auguri"){return total>0&&total%10===0?`🎄 ${label} ha raggiunto ${total} auguri! ${site}`:''}
export async function notifyMilestone(env,total,send=fetch){
  const text=milestoneText(total,env.SITE_URL||undefined,env.SITE_LABEL||undefined);
  if(!text||!env.EVOLUTION_URL||!env.EVOLUTION_API_KEY||!env.EVOLUTION_INSTANCE||!env.NOTIFY_NUMBER)return false;
  const res=await send(`${String(env.EVOLUTION_URL).replace(/\/+$/,'')}/message/sendText/${encodeURIComponent(env.EVOLUTION_INSTANCE)}`,
    {method:'POST',headers:{'content-type':'application/json',apikey:env.EVOLUTION_API_KEY},body:JSON.stringify({number:env.NOTIFY_NUMBER,text})});
  if(!res.ok)console.error('whatsapp notify failed',res.status);
  return res.ok;
}
export const WISHES_TTL=10;
// Codice d'invito anonimo: 8 caratteri casuali + 6 di firma (HMAC con il segreto WISH_CODE_SECRET).
// Non contiene dati personali; il server accetta un solo augurio per codice.
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32=bytes=>{let bits=0,v=0,out='';for(const b of bytes){v=(v<<8)|b;bits+=8;while(bits>=5){out+=B32[(v>>>(bits-5))&31];bits-=5}}return out};
const enc=new TextEncoder();
async function signature(secret,body){
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return b32(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(body)))).slice(0,6);
}
export async function makeCode(secret){return makeCodeFrom(secret,b32(crypto.getRandomValues(new Uint8Array(5))))}
export async function makeCodeFrom(secret,body){return body+await signature(secret,body)}
export async function validCode(secret,code){
  if(!secret||typeof code!=='string'||!/^[A-Z2-7]{14}$/.test(code))return false;
  const expected=await signature(secret,code.slice(0,8)), given=code.slice(8);
  let diff=0;for(let i=0;i<6;i++)diff|=expected.charCodeAt(i)^given.charCodeAt(i);
  return diff===0;
}
export async function codeHash(code){return b32(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(code))))}
export async function api(request, env, ctx) {
  const url = new URL(request.url);
  // Prova dell'avviso: attiva solo mentre esiste il segreto temporaneo NOTIFY_TEST_TOKEN.
  if(url.pathname==='/api/notify-test'){
    if(request.method!=='POST'||!env.NOTIFY_TEST_TOKEN||request.headers.get('x-test-token')!==env.NOTIFY_TEST_TOKEN)return json({error:'not_found'},404);
    const ok=await notifyMilestone(env,10,(u,o)=>fetch(u,{...o,body:JSON.stringify({number:env.NOTIFY_NUMBER,text:`🎄 Prova: da ora riceverai un messaggio ogni 10 auguri sull'albero. ${env.SITE_URL||'https://wishtree.blazar.group'}`})}));
    return json({sent:ok},ok?200:502);
  }
  if(url.pathname !== '/api/wishes' && url.pathname !== '/api/mine') return json({error:'not_found'},404);
  if(!env.DB) return json({error:'database_unavailable'},503);
  if(url.pathname==='/api/mine'){
    if(request.method!=='GET')return json({error:'method_not_allowed'},405);
    const code=url.searchParams.get('c')||'';
    if(!await validCode(env.WISH_CODE_SECRET,code))return json({error:'invalid_code'},400);
    const row=await env.DB.prepare('SELECT wish_id FROM wish_codes WHERE code_hash=?').bind(await codeHash(code)).first();
    const wish=row?await env.DB.prepare('SELECT * FROM (' + allWishes + ') WHERE id=?').bind(row.wish_id).first():null;
    return json({wish:wish??null});
  }
  // Elenco condiviso: per 10 secondi tutti i visitatori ricevono la stessa copia, così il database viene letto poco.
  const cache=globalThis.caches?.default, cacheKey=new Request(url.origin+'/api/wishes');
  if(request.method==='GET') {
    const hit=cache&&await cache.match(cacheKey);
    if(hit) return new Response(hit.body,{status:200,headers:{...Object.fromEntries(hit.headers),'cache-control':'no-store','x-wishes-cache':'hit'}});
    const result = await env.DB.prepare(allWishes + ' ORDER BY created_at ASC,id ASC').all();
    const fresh=json({wishes:result.results, count:result.results.length, codes:Boolean(env.WISH_CODE_SECRET)});
    if(cache){
      const stored=new Response(fresh.clone().body,{headers:{'content-type':'application/json; charset=utf-8','cache-control':'public, max-age='+WISHES_TTL}});
      const job=cache.put(cacheKey,stored).catch(()=>{});
      if(ctx?.waitUntil)ctx.waitUntil(job);else await job;
    }
    return fresh;
  }
  if(request.method!=='POST') return json({error:'method_not_allowed'},405);
  if(request.headers.get('origin') && request.headers.get('origin') !== url.origin) return json({error:'invalid_origin'},403);
  if(!request.headers.get('content-type')?.includes('application/json')) return json({error:'invalid'},415);
  const raw=await request.text(); if(raw.length>2000) return json({error:'invalid'},413);
  let body;try{body=JSON.parse(raw)}catch{return json({error:'invalid'},400)}
  if(!body || typeof body!=='object' || typeof body.name!=='string' || typeof body.message!=='string' || !allowedColors.has(body.color) || body.consent!==true || body.website || typeof body.id!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id))return json({error:'invalid'},400);
  const name=body.name.trim(), message=body.message.trim();
  if(!name||name.length>50||!message||message.length>200)return json({error:'invalid'},400);
  if(env.WISH_CODE_SECRET){
    if(!await validCode(env.WISH_CODE_SECRET,body.code))return json({error:'invalid_code'},403);
    const hash=await codeHash(body.code);
    await env.DB.prepare('INSERT OR IGNORE INTO wish_codes(code_hash,wish_id) VALUES(?1,?2)').bind(hash,body.id).run();
    const owner=await env.DB.prepare('SELECT wish_id FROM wish_codes WHERE code_hash=?').bind(hash).first();
    if(owner?.wish_id!==body.id){
      const existing=await env.DB.prepare('SELECT * FROM (' + allWishes + ') WHERE id=?').bind(owner?.wish_id).first();
      return json({error:'already',wish:existing??null},409);
    }
  }
  const inserted=await env.DB.prepare('INSERT OR IGNORE INTO wishes(id,name,message,color) SELECT ?1,?2,?3,?4 WHERE NOT EXISTS (SELECT 1 FROM wishes_test WHERE id=?1)').bind(body.id,name,message,body.color).run();
  const wish=await env.DB.prepare('SELECT * FROM (' + allWishes + ') WHERE id=?').bind(body.id).first();
  if(!wish || wish.name!==name || wish.message!==message || wish.color!==body.color)return json({error:'conflict'},409);
  if(inserted?.meta?.changes===1){
    if(cache){const gone=cache.delete(cacheKey).catch(()=>{});if(ctx?.waitUntil)ctx.waitUntil(gone);else await gone}
    const counted=await env.DB.prepare('SELECT COUNT(*) AS n FROM (' + allWishes + ')').first();
    const job=notifyMilestone(env,Number(counted?.n)).catch(e=>console.error('whatsapp notify error',e.message));
    if(ctx?.waitUntil)ctx.waitUntil(job);
  }
  return json({wish},201);
}
