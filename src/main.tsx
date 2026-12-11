import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ApiError,demo,getCampaign,getOwnWish,live,sendWish,token } from './api';
import { colorNames, copy } from './copy';
import { colors, money, normalize, seedWishes, summarizeDemo, type Campaign, type Color, type Language, type Submission, type Wish } from './model';
import type { TreeHandle } from './tree';
import './style.css';

const Admin = lazy(() => import('./admin'));
const base=import.meta.env.BASE_URL;
const asset=(file:string)=>base+'assets/'+file;
const blank: Campaign = {charities:[],totals:[],count:0,wishes:[],open:false};
const number=(n:number,language:Language)=>new Intl.NumberFormat(language).format(n);
function Icon({name,size=21}:{name:string;size?:number}) {
  const paths:Record<string,string> = {
    star:'M12 2c1.4 6 4 8.6 10 10-6 1.4-8.6 4-10 10-1.4-6-4-8.6-10-10 6-1.4 8.6-4 10-10Z',
    left:'m14 7-5 5 5 5',
    right:'m10 7 5 5-5 5',
    pause:'M9 5v14m6-14v14',
    play:'m9 5 11 7-11 7Z',
    down:'M12 4v15m-5-5 5 5 5-5',
    close:'m6 6 12 12M6 18 18 6',
    heart:'M20.8 9.3c0 3.4-4.3 7-8.8 10.1-4.5-3.1-8.8-6.7-8.8-10.1a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z',
    world:'M12 22A10 10 0 1 0 12 2a10 10 0 0 0 0 20Zm0 0c-3-3-4-6.4-4-10s1-7 4-10c3 3 4 6.4 4 10s-1 7-4 10ZM2 12h20',
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const el=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=el.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({preventScroll:true});
    return ()=>dialog?.close();
  },[]);
  return <dialog ref={el} aria-labelledby="modal-heading" onCancel={e=>{ e.preventDefault(); close(); }}>
    <div className="dialog-head"><h2 id="modal-heading">{title}</h2><button className="plain control" type="button" aria-label={document.documentElement.lang==='en'?'Close':'Chiudi'} onClick={close}><Icon name="close"/></button></div>
    {children}
  </dialog>;
}

function TreeStage({wishes,active,arrival,select,language}:{wishes:Wish[];active:Wish|undefined;arrival:string;select:(id:string)=>void;language:Language}) {
  const host=useRef<HTMLDivElement>(null);
  const engine=useRef<TreeHandle>(null);
  const selected=useRef(select);
  selected.current=select;
  const scene=useRef({wishes,active,arrival});
  scene.current={wishes,active,arrival};
  const [mode,setMode]=useState<'loading'|'3d'|'still'>('loading');
  const [paused,setPaused]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  const t=copy[language];
  useEffect(()=>{
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    let cancelled=false;
    const init=()=>{
      engine.current?.destroy(); engine.current=null;
      setPaused(preference.matches);
      const target=host.current;
      if(!target) return;
      if(!document.createElement('canvas').getContext('webgl2')) {setMode('still');return;}
      import('./tree').then(({createTree})=>{
        if(cancelled || engine.current) return;
        try{
          engine.current=createTree(target,id=>selected.current(id),preference.matches,()=>{
            engine.current?.destroy();engine.current=null;setMode('still');
          });
          const {wishes,active,arrival}=scene.current;
          engine.current.update(wishes,active?.id??'',arrival);
          setMode('3d');
        }catch {setMode('still');}
      }).catch(()=>{if(!cancelled) setMode('still');});
    };
    init();
    preference.addEventListener('change',init);
    return()=>{cancelled=true;preference.removeEventListener('change',init);engine.current?.destroy();engine.current=null;};
  },[]);
  useEffect(()=>engine.current?.update(wishes,active?.id??'',arrival),[wishes,active,arrival]);
  return <section className="stage" aria-label={t.stage} data-render={mode} id="tree">
    <div className="orbital-ambient" aria-hidden="true"/>
    <div className="tree-viewport">
      {mode!=='3d' && <img className="scene-still" src={asset('tree-still.webp')} alt="" fetchPriority="high"/>}
      <div className="tree-host" ref={host}/>
    </div>
    <div className="tree-bottom">
      {mode==='3d' && <div className="tree-controls">
        <button className="plain control" type="button" onClick={()=>engine.current?.rotate(-1)} aria-label={t.left}><Icon name="left" size={18}/></button>
        <button className="plain control" type="button" onClick={()=>{engine.current?.auto(paused);setPaused(!paused);}}
          aria-label={paused?t.play:t.pause}><Icon name={paused?'play':'pause'} size={18}/></button>
        <button className="plain control" type="button" onClick={()=>engine.current?.rotate(1)} aria-label={t.right}><Icon name="right" size={18}/></button>
      </div>}
      <p className="tree-hint">{mode==='still'?t.fallback:t.drag}</p>
    </div>
  </section>;
}

function WishForm({language,charities,submit,close}:{language:Language;charities:Campaign['charities'];submit:(values:Submission)=>Promise<void>;close:()=>void}) {
  const t=copy[language];
  const [message,setMessage]=useState('');
  const [color,setColor]=useState<Color>('gold');
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  async function onSubmit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();if(saving) return;
    const data=new FormData(e.currentTarget);
    setError('');setSaving(true);
    try{
      const payload=normalize({name:String(data.get('name')??''),company:String(data.get('company')??''),
        message,charity:String(data.get('charity')??''),color,consent:data.has('consent'),website:String(data.get('website')??'')},charities);
      await submit(payload);
    }catch(error){
      const code=error instanceof ApiError ? error.code : error instanceof Error ? error.message : '';
      setError(code==='already_used'?t.used:code==='closed'?t.closed:code==='invalid_invite'?t.invalid:
        code==='invalid'?t.error:t.offline);
    }finally{setSaving(false);}
  }
  return <Modal title={t.formTitle} close={close}><p className="muted">{t.formText}</p>
    {demo && <p className="form-note">{t.demoPrivacy}</p>}
    <form className="wish-form" onSubmit={onSubmit}>
      <div className="form-grid">
        <label>{t.name}<input name="name" required maxLength={50} autoComplete="off" autoFocus/></label>
        <label>{t.company}<input name="company" maxLength={80} autoComplete="off"/></label>
      </div>
      <label>{t.message}<textarea required maxLength={200} rows={3} value={message} onChange={e=>setMessage(e.target.value)}/>
        <small className="counter">{message.length}/200</small></label>
      <fieldset><legend>{t.color}</legend><div className="swatches">
        {(Object.keys(colors) as Color[]).map(key=><label key={key} style={{'--orb':colors[key]} as CSSProperties}>
          <input type="radio" name="color" value={key} checked={color===key} onChange={()=>setColor(key)}/>
          <span aria-hidden="true"/><small>{colorNames[language][key]}</small></label>)}
      </div></fieldset>
      <label>{t.charity}<select name="charity" required defaultValue=""><option value="" disabled>{t.choose}</option>
        {charities.map(c=><option key={c.id} value={c.id}>{language==='en'&&c.id==='italia'?'Italian beneficiary · to be confirmed':c.name} · {money(c.amount,c.currency,language)}</option>)}
      </select></label>
      <label className="trap" aria-hidden="true">Website<input autoComplete="off" tabIndex={-1} name="website" aria-hidden="true"/></label>
      <label className="check"><input type="checkbox" name="consent" required/><span>{t.consent}</span></label>
      {!demo && <a className="inline-link" href={base+'privacy.html'} target="_blank" rel="noreferrer">{t.info}</a>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary wide" type="submit" disabled={saving}><Icon name="star"/>{saving?t.saving:t.submit}</button>
    </form>
  </Modal>;
}

function App(){
  const [language,setLanguage]=useState<Language>(()=>new URLSearchParams(location.search).get('lang')==='en'?'en':'it');
  const [campaign,setCampaign]=useState<Campaign>(()=>demo?summarizeDemo(seedWishes):blank);
  const [received,setReceived]=useState<Wish>();
  const [active,setActive]=useState<Wish>();
  const [arrival,setArrival]=useState('');
  const [panel,setPanel]=useState<'form'|'wish'|'thanks'|'privacy'|'notice'>();
  const [notice,setNotice]=useState<'closed'|'invalid'|'offline'>('invalid');
  const [eligible,setEligible]=useState(false);
  const [inviteError,setInviteError]=useState(false);
  const [unavailable,setUnavailable]=useState(false);
  const [shown,setShown]=useState(12);
  const [pageReady,setPageReady]=useState(demo);
  const t=copy[language];
  useEffect(()=>{document.documentElement.lang=language;},[language]);
  useEffect(()=>{
    if(demo) return;
    let cancelled=false;
    const refresh=async()=>{
      try{const data=await getCampaign();if(!cancelled){setCampaign(data);setUnavailable(false);}}
      catch{if(!cancelled)setUnavailable(true);}
      finally{if(!cancelled)setPageReady(true);}
    };
    const refreshOwn=async()=>{
      if(!token) return;
      try{
        const {valid,wish}=await getOwnWish();
        if(cancelled)return;
        setEligible(valid);setInviteError(false);
        if(wish) {
          setReceived(previous=>previous?.status===wish.status ? previous : wish);
          setActive(previous=>previous?.id===wish.id && previous.status!==wish.status
            ? wish.status==='removed'||wish.status==='rejected' ? undefined : wish : previous);
        }
      }catch{if(!cancelled)setInviteError(true);}
    };
    void refresh();void refreshOwn();
    const timer=setInterval(()=>{
      if(document.visibilityState==='visible'){void refresh();void refreshOwn();}
    },45000);
    return()=>{cancelled=true;clearInterval(timer);};
  },[]);
  useEffect(()=>{
    if(!arrival) return;
    const id=setTimeout(()=>{setArrival('');setPanel('thanks');},matchMedia('(prefers-reduced-motion: reduce)').matches?80:1350);
    return()=>clearTimeout(id);
  },[arrival]);
  const privateOrb=received && (received.status==='pending'||received.status==='approved') &&
    !campaign.wishes.some(w=>w.id===received.id) ? received : undefined;
  const sceneWishes=privateOrb?[...campaign.wishes,privateOrb]:campaign.wishes;
  const goTree=()=>document.getElementById('tree')?.scrollIntoView({
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
  function select(id:string){
    const wish=sceneWishes.find(w=>w.id===id);
    if(wish){setActive(wish);setPanel('wish');}
  }
  function begin(){
    if(received && !demo){setActive(received);setPanel('wish');return;}
    if(demo || (eligible && campaign.open && !unavailable && !inviteError)){setPanel('form');return;}
    setNotice(unavailable||inviteError?'offline':!campaign.open?'closed':'invalid');setPanel('notice');
  }
  async function submit(input:Submission){
    let wish:Wish;
    if(demo){
      const {consent: _consent,website: _website,...publicFields}=input;
      wish={...publicFields,id:crypto.randomUUID()};
      setCampaign(current=>summarizeDemo([...current.wishes,wish]));
    }else{
      try{wish=await sendWish(input);}
      catch(error){
        if(error instanceof ApiError && error.code==='already_used'){
          const {wish:stored}=await getOwnWish();
          if(stored){setReceived(stored);setActive(stored);setPanel('wish');return;}
        }
        throw error;
      }
    }
    setPanel(undefined);setReceived(wish);setActive(wish);setArrival(wish.id);goTree();
  }
  const charity=campaign.charities.find(c=>c.id===received?.charity);
  const close=()=>setPanel(undefined);
  const titleLogo=<img src={asset('blazar-white.png')} width="155" height="50" alt="Blazar Group"/>;
  return <div className="site">
    <header className="site-header frame">
      <a className="brand" href={base} aria-label="Blazar Tree of Wishes">{titleLogo}</a>
      <nav aria-label={language==='en'?'Site navigation':'Navigazione del sito'}>
        <a className="top-wishes" href="#wishes" onClick={e=>{ e.preventDefault(); document.getElementById('wishes')?.scrollIntoView(); }}>{t.nav}</a>
        <button className="plain language" type="button" onClick={()=>setLanguage(language==='it'?'en':'it')}
          aria-label={language==='it'?'Switch to English':'Passa all’italiano'}><Icon name="world" size={16}/>{language==='it'?'EN':'IT'}</button>
      </nav>
    </header>
    <main>
      <div className="hero frame">
        <div className="hero-copy">
          <div className="season"><span></span>{t.season}{demo&&<span className="mode">{t.demo}</span>}</div>
          <h1 aria-label="Blazar Tree of Wishes">Tree of<br/><em>Wishes<span>.</span></em></h1>
          <h2>{t.payoff}</h2>
          <p className="hero-intro">{t.intro}</p>
          <p className="hero-promise">{t.promise}</p>
        </div>
        <TreeStage wishes={sceneWishes} active={active} arrival={arrival} select={select} language={language}/>
        <div className="hero-actions">
          <button type="button" className="button primary" disabled={!pageReady||Boolean(arrival)} onClick={begin}><Icon name="star"/>{received&&!demo?t.mine:t.add}</button>
          <a className="button secondary" href="#wishes" onClick={e=>{e.preventDefault();document.getElementById('wishes')?.scrollIntoView();}}>{t.goList}<Icon name="down" size={17}/></a>
          {demo && <p className="demo-caption">{t.demoNote}</p>}
          {demo && received && !arrival && <button className="plain inline-link own-link" type="button" onClick={()=>select(received.id)}>{t.mine}</button>}
          {arrival && <p className="demo-caption" role="status">{t.preview}</p>}
        </div>
      </div>
      <section className="impact frame" aria-label={t.stats}>
        <div className="impact-stat">
          <Icon name="star" size={22}/><div><strong>{pageReady&&!unavailable?number(campaign.count,language):'—'}</strong><span>{t.count}</span></div>
        </div>
        {campaign.charities.map(c=>{
          const totals=campaign.totals.filter(item=>item.charity===c.id);
          const displayName=language==='en'&&c.id==='italia'?'Italian beneficiary · to be confirmed':c.name;
          return <div className="impact-charity" key={c.id}>
            <div className="impact-name">{c.logo&&<img src={c.logo} alt=""/>}{c.url?<a href={c.url} target="_blank" rel="noreferrer">{displayName}</a>:displayName}</div>
            {c.description&&<p className="charity-description">{c.description}</p>}
            {totals.map(total=><div key={total.currency} className="amounts"><div><strong>{money(total.pledged,total.currency,language)}</strong><span>{t.pledged}</span></div>
              <div><strong>{money(total.paid,total.currency,language)}</strong><span>{t.paid}</span></div></div>)}
          </div>;
        })}
      </section>
      <section className="wish-wall frame" id="wishes">
        <h2>{t.wallTitle}</h2><p>{t.wallNote}</p>
        {campaign.wishes.length===0&&<p>{t.wallEmpty}</p>}
        <div className="wish-grid">{[...campaign.wishes].reverse().slice(0,shown).map(w=>
          <button className="wish-card" type="button" key={w.id} onClick={()=>select(w.id)} style={{'--orb':colors[w.color]} as CSSProperties}>
            <span className="wish-author"><i/><strong>{w.name}</strong>{w.company&&<small>{w.company}</small>}</span><span className="quote">«{w.message}»</span>
          </button>)}</div>
        {campaign.wishes.length>shown&&<button className="button secondary" type="button" onClick={()=>setShown(shown+12)}>{t.more}</button>}
      </section>
    </main>
    <footer className="frame site-footer"><span>© 2026 Blazar Group</span>
      <button className="plain" type="button" onClick={()=>setPanel('privacy')}>{t.privacy}</button>
    </footer>
    {panel==='form'&&<WishForm language={language} charities={campaign.charities.filter(c=>c.enabled!==false)} submit={submit} close={close}/>}
    {panel==='wish'&&active&&<Modal title={active.status==='removed'?t.removed:active.name} close={close}>
      {active.company&&<p className="muted">{active.company}</p>}
      {active.status==='pending'&&<p className="form-note">{t.pendingText}</p>}
      {active.status==='rejected'&&<p className="form-note">{t.rejected}</p>}
      {active.message&&<blockquote className="wish-quote">«{active.message}»</blockquote>}
      {active.status!=='rejected'&&active.status!=='removed'&&<button className="button secondary" type="button" onClick={()=>{close();goTree();}}>{t.view}</button>}
    </Modal>}
    {panel==='thanks'&&received&&<Modal title={`${t.thankYou}, ${received.name}.`} close={close}>
      <div className="thanks-orb" style={{'--orb':colors[received.color]} as CSSProperties}/>
      <h3>{demo?t.demoThanks:t.thanks}</h3>
      <p className="muted">{demo?t.demoNote:charity&&(language==='it'?
        `Dopo l’approvazione, Blazar destinerà ${money(received.amount??charity.amount,received.currency??charity.currency,language)} a ${charity.name}.`:
        `After approval, Blazar will pledge ${money(received.amount??charity.amount,received.currency??charity.currency,language)} to ${charity.name}.`)}</p>
      {!demo&&<p className="form-note">{t.pendingText}</p>}
      <button className="button primary" type="button" onClick={()=>{close();goTree();}}><Icon name="star"/>{t.view}</button>
    </Modal>}
    {panel==='notice'&&<Modal title={t.formTitle} close={close}><p>{t[notice]}</p></Modal>}
    {panel==='privacy'&&<Modal title={t.info} close={close}>
      {demo?<p>{t.demoPrivacy}</p>:<p>{language==='it'?'Blazar usa i dati per moderare e pubblicare gli auguri e gestire l’iniziativa. Puoi usare uno pseudonimo.':'Blazar uses your data to moderate and publish wishes and administer the campaign. You may use an alias.'}</p>}
      {!demo&&campaign.privacyContact&&<p>{language==='it'?'Contatto privacy':'Privacy contact'} <a className="inline-link" href={'mailto:'+campaign.privacyContact}>{campaign.privacyContact}</a></p>}
      {!demo&&campaign.retentionDays&&<p>{language==='it'?`Conservazione dei contenuti: fino a ${campaign.retentionDays} giorni dopo la chiusura.`:`Content retention: up to ${campaign.retentionDays} days after closing.`}</p>}
      <a className="inline-link" href={base+'privacy.html'} target="_blank" rel="noreferrer">{t.info}</a>
    </Modal>}
  </div>;
}

const admin = new URLSearchParams(location.search).has('admin');
createRoot(document.getElementById('root')!).render(admin
  ? <Suspense fallback={<div className="frame">Blazar Tree of Wishes</div>}><Admin configured={live}/></Suspense>
  : <App/>);
