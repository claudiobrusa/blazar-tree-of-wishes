const allowedColors = new Set(['gold','cyan','silver','violet','rose','emerald','lagoon','plum','coral','copper','pearl','midnight']);
const json=(payload,status=200)=>new Response(JSON.stringify(payload),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
// The previous public version accepted five colors. Keep its rows intact.
const allWishes = 'SELECT id,name,message,color,created_at FROM wishes_test UNION ALL SELECT id,name,message,color,created_at FROM wishes';
export async function api(request, env) {
  const url = new URL(request.url);
  if(url.pathname !== '/api/wishes') return json({error:'not_found'},404);
  if(!env.DB) return json({error:'database_unavailable'},503);
  if(request.method==='GET') {
    const result = await env.DB.prepare(allWishes + ' ORDER BY created_at ASC,id ASC').all();
    return json({wishes:result.results, count:result.results.length});
  }
  if(request.method!=='POST') return json({error:'method_not_allowed'},405);
  if(request.headers.get('origin') && request.headers.get('origin') !== url.origin) return json({error:'invalid_origin'},403);
  if(!request.headers.get('content-type')?.includes('application/json')) return json({error:'invalid'},415);
  const raw=await request.text(); if(raw.length>2000) return json({error:'invalid'},413);
  let body;try{body=JSON.parse(raw)}catch{return json({error:'invalid'},400)}
  if(!body || typeof body!=='object' || typeof body.name!=='string' || typeof body.message!=='string' || !allowedColors.has(body.color) || body.consent!==true || body.website || typeof body.id!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id))return json({error:'invalid'},400);
  const name=body.name.trim(), message=body.message.trim();
  if(!name||name.length>50||!message||message.length>200)return json({error:'invalid'},400);
  await env.DB.prepare('INSERT OR IGNORE INTO wishes(id,name,message,color) SELECT ?1,?2,?3,?4 WHERE NOT EXISTS (SELECT 1 FROM wishes_test WHERE id=?1)').bind(body.id,name,message,body.color).run();
  const wish=await env.DB.prepare('SELECT * FROM (' + allWishes + ') WHERE id=?').bind(body.id).first();
  if(!wish || wish.name!==name || wish.message!==message || wish.color!==body.color)return json({error:'conflict'},409);
  return json({wish},201);
}
