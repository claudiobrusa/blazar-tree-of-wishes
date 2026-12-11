import { useState, type FormEvent, type ReactNode } from 'react';
import { ApiError,request,rpc } from './api';
import { csv,makeInvitations,type CsvValue } from './invitations';
import { money,type Charity,type Totals,type Wish } from './model';

type Counts={generated:number;sent:number;received:number;approved:number;participated_sent:number};
type Batch={batch:string;created_at:string;generated:number;sent:number};
type Payment={id:string;charity:string;currency:Charity['currency'];amount:number;paid_at:string;reference:string};
type Config={closes_at:string;retention_days:number;accepting:boolean;invite_limit:number;privacy_contact:string|null};
type Entry=Wish & {created_at:string;amount:number;currency:Charity['currency']};
type Beneficiary=Charity & {enabled:boolean};
type Overview={campaign:Config;charities:Beneficiary[];totals:Totals[];counts:Counts;wishes:Entry[];batches:Batch[];payments:Payment[]};

const currency=(n:number,c:Charity['currency'])=>money(n,c,'it');
const formatDate=(s:string)=>new Intl.DateTimeFormat('it-IT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Rome'}).format(new Date(s));
const localDateTime=(s:string)=>{
  const d=new Date(s);
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
};
const input=(form:FormData,key:string)=>String(form.get(key)??'');
const statuses={pending:'In moderazione',approved:'Approvato',rejected:'Rifiutato',removed:'Rimosso'};
const emptyCharity:Beneficiary={id:'',name:'',currency:'EUR',amount:500,enabled:false};
const base=()=>{
  const url=new URL(location.href);url.search='';url.hash='';return url.href;
};
function saveCsv(name:string,rows:CsvValue[][]){
  const blob=new Blob([csv(rows)],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob), link=document.createElement('a');
  link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function Section({title,children}:{title:string;children:ReactNode}){
  return <section><h2>{title}</h2>{children}</section>;
}
function formAction(action:(fields:FormData)=>void){
  return (e:FormEvent<HTMLFormElement>)=>{e.preventDefault();action(new FormData(e.currentTarget));};
}

export default function Admin({configured}: {configured:boolean}) {
  const [access,setAccess]=useState('');
  const [data,setData]=useState<Overview>();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState(false);
  const [filter,setFilter]=useState<''|'pending'|'approved'|'rejected'|'removed'>('pending');
  const [batch,setBatch]=useState<{id:string;links:string[];refs:string[]}>();
  const [remove,setRemove]=useState('');
  const [confirmPurge,setConfirmPurge]=useState(false);
  const [editing,setEditing]=useState<string>();

  async function run(action:()=>Promise<void>){
    if(busy)return;
    setBusy(true);setError(false);setMessage('');
    try{await action();}
    catch(e){
      setError(true);
      const code=e instanceof ApiError?e.code:e instanceof Error?e.message:'';
      if(e instanceof ApiError&&e.status===401&&access){setAccess('');setData(undefined);}
      setMessage(code==='forbidden'?'Questo account non ha accesso al pannello.':
        code==='invite_limit'?'Operazione oltre il limite di inviti configurato.':
        code==='duplicate_payment'?'Questo riferimento di versamento è già registrato.':
        code==='invalid_transition'?'Lo stato è cambiato. Aggiorna il pannello e riprova.':
        code==='input_refs'?'Inserisci un riferimento per ogni invito oppure lascia il campo vuoto.':
        code==='invalid'?'Verifica i dati e riprova.':
        'Operazione non riuscita. Verifica i dati, la sessione e la connessione.');
    }finally{setBusy(false);}
  }
  async function signIn(fields:FormData) {
    await run(async()=>{
      const auth=await request<{access_token:string}>('/auth/v1/token?grant_type=password',{email:input(fields,'email'),password:input(fields,'password')});
      const overview=await rpc<Overview>('admin_overview',{},auth.access_token);
      setAccess(auth.access_token);setData(overview);
    });
  }
  function change<T>(method:string,args:unknown,success:string|((result:T)=>string),onDone?:(result:T)=>void) {
    void run(async()=>{
      const result=await rpc<T>(method,args,access);
      onDone?.(result);
      setData(await rpc<Overview>('admin_overview',{},access));
      setMessage(typeof success==='function'?success(result):success);
    });
  }
  async function generate(fields:FormData){
    await run(async()=>{
      const count=Number(input(fields,'count'));
      const refs=input(fields,'refs').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      if(refs.length&&refs.length!==count)throw new Error('input_refs');
      const entries=await makeInvitations(count,base());
      const id=await rpc<string>('admin_register_invites',{hashes:entries.map(x=>x.hash)},access);
      setBatch({id,links:entries.map(x=>x.link),refs});
      setData(await rpc<Overview>('admin_overview',{},access));
      setMessage(`${count} inviti creati. Scarica subito il CSV.`);
    });
  }
  function signOut(){
    const prior=access;setAccess('');setData(undefined);setBatch(undefined);setMessage('');setEditing(undefined);
    void request('/auth/v1/logout',{},prior).catch(()=>{});
  }
  const alert=message&&<p role={error?'alert':'status'} className={error?'error':'admin-notice'}>{message}</p>;
  const campaign=data?.campaign;
  const charity=data?.charities.find(c=>c.id===editing)??emptyCharity;
  return <main className="frame admin">
    <a className="inline-link" href={base()}>Blazar Tree of Wishes</a>
    <h1>Amministrazione</h1>
    {!configured&&<p>La modalità demo non richiede un account amministrativo.</p>}
    {configured&&!data&&<Section title="Accedi con il tuo account Blazar">
      <form className="admin-login" onSubmit={formAction(signIn)}>
        <label>Email<input type="email" name="email" autoComplete="username" required/></label>
        <label>Password<input type="password" name="password" autoComplete="current-password" required/></label>
        <button className="button primary" disabled={busy}>{busy?'Accesso in corso…':'Accedi'}</button>
      </form>
      {alert}
    </Section>}
    {data&&campaign&&<>
      <div className="admin-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={()=>void run(async()=>setData(await rpc<Overview>('admin_overview',{},access)))}>Aggiorna</button>
        <button type="button" className="button secondary" disabled={busy} onClick={signOut}>Esci</button>
      </div>
      {alert}
      <Section title="Andamento">
        <div className="admin-metrics">
          <div><strong>{data.counts.generated}</strong>Inviti generati</div><div><strong>{data.counts.sent}</strong>Inviti inviati</div>
          <div><strong>{data.counts.received}</strong>Auguri ricevuti</div><div><strong>{data.counts.approved}</strong>Partecipazioni valide</div>
          <div><strong>{data.counts.sent?new Intl.NumberFormat('it-IT',{style:'percent',maximumFractionDigits:1}).format(data.counts.participated_sent/data.counts.sent):'—'}</strong>Tasso sugli inviti inviati</div>
        </div>
        {data.totals.map(row=><p key={row.charity+row.currency}><strong>{data.charities.find(c=>c.id===row.charity)?.name}</strong> · {currency(row.pledged,row.currency)} impegnati · {currency(row.paid,row.currency)} versati</p>)}
      </Section>
      <Section title="Moderazione">
        <div className="admin-actions">
          <label>Stato<select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}>
            <option value="">Tutti</option>{Object.entries(statuses).map(([v,n])=><option key={v} value={v}>{n}</option>)}
          </select></label>
          <button type="button" className="button secondary" onClick={()=>saveCsv('blazar-auguri.csv',[
            ['id','nome','azienda','augurio','beneficiario','stato','ricevuto'],
            ...data.wishes.map(w=>[w.id,w.name??'',w.company??'',w.message??'',w.charity,w.status??'',w.created_at])])}>Esporta auguri CSV</button>
        </div>
        {data.wishes.filter(w=>!filter||w.status===filter).length===0&&<p className="muted">Nessun augurio in questo elenco.</p>}
        <ul className="admin-list">{data.wishes.filter(w=>!filter||w.status===filter).map(w=><li key={w.id}>
          <div><strong>{w.name??'Dati rimossi'}</strong> {w.company&&<span className="muted"> · {w.company}</span>} · {statuses[w.status??'pending']}</div>
          <small>{formatDate(w.created_at)} · {data.charities.find(c=>c.id===w.charity)?.name} · {currency(w.amount,w.currency)}</small>
          {w.message&&<p>«{w.message}»</p>}
          <div className="admin-actions">
            {w.status==='pending'&&<>
              <button type="button" className="button primary" disabled={busy} onClick={()=>change('admin_moderate',{wish_id:w.id,decision:'approved'},'Augurio approvato.')}>Approva</button>
              <button type="button" className="button secondary" disabled={busy} onClick={()=>change('admin_moderate',{wish_id:w.id,decision:'rejected'},'Augurio rifiutato.')}>Rifiuta</button>
            </>}
            {w.status!=='removed'&&(remove===w.id?<>
              <button type="button" className="button secondary" disabled={busy} onClick={()=>change('admin_moderate',{wish_id:w.id,decision:'removed'},'Contenuto rimosso.',()=>setRemove(''))}>Conferma rimozione dei dati</button>
              <button type="button" className="button secondary" onClick={()=>setRemove('')}>Annulla</button>
            </>:<button type="button" className="button secondary" onClick={()=>setRemove(w.id)}>Rimuovi</button>)}
          </div>
        </li>)}</ul>
      </Section>
      <Section title="Inviti">
        <form onSubmit={formAction(generate)}>
          <div className="form-grid">
            <label>Numero di inviti<input name="count" type="number" min="1" max="500" required defaultValue="10"/></label>
            <label>Riferimenti CRM facoltativi, uno per riga<textarea name="refs" placeholder="Es. ID contatto HubSpot" maxLength={40000}/></label>
          </div>
          <p className="muted">Il database conserva solo le impronte dei codici. Scarica il CSV prima di chiudere il pannello.</p>
          <button className="button primary" disabled={busy}>Genera link personali</button>
        </form>
        {batch&&<p><button className="button secondary" type="button" onClick={()=>saveCsv('blazar-inviti.csv',[
          ['contact_id','tree_invite_url','batch_id'],
          ...batch.links.map((link,index)=>[batch.refs[index]??'',link,batch.id])])}>Scarica CSV · {batch.links.length} inviti</button></p>}
        <ul className="admin-list">{data.batches.map(b=><li key={b.batch}>
          <p>{formatDate(b.created_at)} · {b.generated} link · {b.sent} registrati come inviati</p>
          {b.sent<b.generated&&<button type="button" className="button secondary" disabled={busy} onClick={()=>change<number>('admin_mark_sent',{batch_id:b.batch},n=>`${n} inviti registrati come inviati.`)}>Segna il lotto come inviato</button>}
        </li>)}</ul>
      </Section>
      <Section title="Campagna">
        <form key={JSON.stringify(campaign)} onSubmit={formAction(f=>change('admin_configure',{
          closes:new Date(input(f,'closes')).toISOString(),retention:Number(input(f,'days')),
          accepting_wishes:f.has('accepting'),limit_invites:Number(input(f,'limit')),contact:input(f,'contact')},'Impostazioni salvate.'))}>
          <div className="form-grid">
            <label>Chiusura · ora locale del dispositivo<input type="datetime-local" name="closes" defaultValue={localDateTime(campaign.closes_at)} required/></label>
            <label>Conservazione dopo la chiusura (giorni)<input type="number" name="days" min="7" max="730" defaultValue={campaign.retention_days} required/></label>
            <label>Limite totale inviti<input type="number" name="limit" min="1" max="2000" defaultValue={campaign.invite_limit} required/></label>
            <label>Contatto privacy<input type="email" name="contact" maxLength={254} defaultValue={campaign.privacy_contact??''}/></label>
          </div>
          <label className="check"><span><input type="checkbox" name="accepting" defaultChecked={campaign.accepting}/> Accetta nuovi auguri</span></label>
          <button className="button primary" disabled={busy}>Salva campagna</button>
        </form>
        {confirmPurge?<div className="admin-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={()=>change<number>('admin_purge_expired',{},n=>`${n} contenuti scaduti rimossi.`,()=>setConfirmPurge(false))}>Conferma rimozione dei contenuti scaduti</button>
          <button type="button" className="button secondary" onClick={()=>setConfirmPurge(false)}>Annulla</button>
        </div>:<button type="button" className="button secondary admin-space" onClick={()=>setConfirmPurge(true)}>Rimuovi contenuti scaduti</button>}
      </Section>
      <Section title="Beneficiari">
        <label>Beneficiario da configurare<select value={editing??''} onChange={e=>setEditing(e.target.value)}>
          <option value="">Nuovo beneficiario</option>{data.charities.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select></label>
        <form className="admin-space" key={JSON.stringify(charity)} onSubmit={formAction(f=>change('admin_beneficiary',{item:{
          id:input(f,'id'),name:input(f,'name'),currency:input(f,'currency'),amount:Math.round(Number(input(f,'amount'))*100),
          url:input(f,'url'),logo:input(f,'logo'),description:input(f,'description'),enabled:f.has('enabled')
        }},'Beneficiario salvato.',()=>setEditing(input(f,'id'))))}>
          <div className="form-grid">
            <label>Identificativo<input name="id" required pattern="[a-z0-9][a-z0-9\-]{0,30}" defaultValue={charity.id} readOnly={Boolean(charity.id)}/></label>
            <label>Nome<input name="name" required maxLength={100} defaultValue={charity.name}/></label>
            <label>Valuta<select name="currency" defaultValue={charity.currency}><option>CHF</option><option>EUR</option></select></label>
            <label>Importo unitario<input type="number" step=".01" min=".01" max="1000" name="amount" required defaultValue={charity.amount/100}/></label>
            <label>Sito HTTPS<input type="url" name="url" maxLength={500} defaultValue={charity.url??''}/></label>
            <label>URL HTTPS del logo<input type="url" name="logo" maxLength={500} defaultValue={charity.logo??''}/></label>
          </div>
          <label>Descrizione<textarea name="description" rows={2} maxLength={300} defaultValue={charity.description??''}/></label>
          <label className="check"><span><input type="checkbox" name="enabled" defaultChecked={charity.enabled}/> Disponibile per nuovi auguri</span></label>
          <button className="button primary" disabled={busy}>Salva beneficiario</button>
        </form>
      </Section>
      <Section title="Versamenti effettuati">
        <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget), form=e.currentTarget;
          change('admin_record_payment',{beneficiary_id:input(f,'beneficiary'),payment_currency:input(f,'currency'),
            minor_units:Math.round(Number(input(f,'amount'))*100),payment_date:input(f,'date'),
            reference_code:input(f,'reference')},'Versamento registrato.',()=>form.reset());
        }}>
          <div className="form-grid">
            <label>Beneficiario<select name="beneficiary" required>{data.charities.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label>Valuta<select name="currency"><option>CHF</option><option>EUR</option></select></label>
            <label>Importo versato<input type="number" name="amount" min=".01" max="2000000" step=".01" required/></label>
            <label>Data del versamento<input type="date" name="date" required/></label>
          </div>
          <label>Riferimento contabile<input name="reference" required maxLength={120}/></label>
          <button className="button primary" disabled={busy}>Registra versamento</button>
        </form>
        <ul className="admin-list">{data.payments.map(p=><li key={p.id}>{p.paid_at} · {data.charities.find(c=>c.id===p.charity)?.name} · {currency(p.amount,p.currency)} · {p.reference}</li>)}</ul>
      </Section>
    </>}
  </main>;
}
