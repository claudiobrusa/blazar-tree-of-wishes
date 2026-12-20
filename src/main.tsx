import { nomeInvitato } from './nomeInvitato';
import {Guests, Gallery, Paints} from './Guests';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import type { Color } from './model';
import { createTree, type TreeHandle } from './tree';
import { animateScene, duration, type Phase, type Snapshot } from './effects';
import { enamels } from './jewel';
import { AlreadyWritten, forTree, getMine, getWishes, saveWish, type SharedWish } from './shared-wishes';
import { takeInviteCode, withoutCode } from './inviteCode';
import { Chimes } from './chimes';
import { readOwnWish, rememberOwnWish } from './ownWish';
import { Celebration, Fireworks } from './Celebration';
import { crossedMilestone, previewMilestone, previewSparks, SPARK } from './milestone';
import './parchment.css';
import './christmas.css';
import './polish.css';

const hues:Record<Color,string>={cyan:'Blu zaffiro',gold:'Oro',rose:'Rosso rubino',silver:'Argento',violet:'Viola',emerald:'Verde smeraldo',lagoon:'Turchese',plum:'Orchidea',coral:'Corallo',copper:'Rame',pearl:'Perla',midnight:'Blu notte'};
const verses=['Ogni augurio accende una luce.','Ogni luce racconta una storia.','Ogni storia ci avvicina.','Insieme illuminiamo il futuro.'];
const icons={
 gift:'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9Q2 9 5 4Q9 0 12 9Q15 0 19 4Q22 9 12 9Z',
 pine:'M12 2 5.5 10h3.1l-5 5.2h3.6L3 20h18l-4.2-4.8h3.6l-5-5.2h3.1L12 2Zm0 18v2',
 feather:'m3 21 12-12M6 17l-.3-4.5a6.1 6.1 0 0 1 1.8-4.7l4.7-4.4a5.8 5.8 0 0 1 8.3 8l-1.6 1.8H15l1.5 2-1.7 1.7a5.6 5.6 0 0 1-4.4 1.6L6 18Z',
 audio:'M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5',
 pause:'M8 5v14m8-14v14',play:'M7 4v16l12-8Z',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
 close:'m6 6 12 12M6 18 18 6',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',
 book:'M12 6C8.5 4 5 4 2 5v14c3-1 6.5-1 10 1 3.5-2 7-2 10-1V5c-3-1-6.5-1-10 1Zm0 0v14',
 orb:'M9 6V3h6v3m-3 0a8 8 0 1 0 .01 0M7 13a5 5 0 0 1 3-4',
};
function Icon({name,size=21}:{name:keyof typeof icons;size?:number}){
 return <svg width={size} height={size} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.65" viewBox="0 0 24 24" aria-hidden="true"><path d={icons[name]}/></svg>
}
function Control({label,icon,click}:{label:string;icon:keyof typeof icons;click:()=>void}){
 return <button type="button" className="control" title={label} aria-label={label} onClick={click}><Icon name={icon} size={19}/></button>
}
const branchSpots=[[50,26],[59,36],[40,40],[52,49],[33,56],[67,58],[45,67],[60,75]];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function App(){
 const [nomeDaMail] = useState(() => nomeInvitato(new URLSearchParams(location.search).getAll('nome')));
 const stage=useRef<HTMLDivElement>(null),treeHost=useRef<HTMLDivElement>(null),tree=useRef<TreeHandle|null>(null);
 const [phase,setPhase]=useState<Phase>('home');
 const [reduced,setReduced]=useState(motion.matches), [paused,setPaused]=useState(false),[audio,setAudio]=useState(true);
 const [wishes,setWishes]=useState<SharedWish[]>([]),[offline,setOffline]=useState(false);
 const [active,setActive]=useState<SharedWish>(),[recent,setRecent]=useState(readOwnWish),[arrived,setArrived]=useState(false);
 const [color,setColor]=useState<Color>('cyan'),[name,setName]=useState(''),[message,setMessage]=useState('');
 const [saving,setSaving]=useState(false),[error,setError]=useState(''),[is3d,set3d]=useState(true);
 const [fromTree,setFromTree]=useState(false);
 const gallery=useRef<HTMLDialogElement>(null);
 const [visit,setVisit]=useState({i:0,id:0});
 const [browsing,setBrowsing]=useState(false);
 const [ownId,setOwnId]=useState(readOwnWish);
 const [code]=useState(()=>takeInviteCode(location.search));
 const [codesRequired,setCodesRequired]=useState(false);
 useEffect(()=>{
   if(new URLSearchParams(location.search).has('c'))history.replaceState(history.state,'',withoutCode(location.href));
   if(!code)return;
   let live=true;
   getMine(code).then(({wish})=>{if(live&&wish){rememberOwnWish(wish.id);setOwnId(wish.id);setRecent(r=>r||wish.id)}}).catch(()=>{});
   return()=>{live=false};
 },[code]);
 const [party,setParty]=useState(()=>previewMilestone(location.search));
 const seen=useRef(-1);
 const [sparks,setSparks]=useState(()=>previewSparks(location.search));
 const chimes=useMemo(()=>new Chimes(),[]);
 useEffect(()=>setAudio(chimes.enabled),[chimes]);
 const formId=useRef(''),lastAttempt=useRef(''),start=useRef(0),origin=useRef<Snapshot['origin']>(undefined);
 const panel=useRef<HTMLDialogElement>(null),list=useRef<HTMLDialogElement>(null),nameField=useRef<HTMLInputElement>(null);
 const homeTitle=useRef<HTMLHeadingElement>(null),treeTitle=useRef<HTMLHeadingElement>(null);
 const select=useRef<(id:string)=>void>(()=>{}),inflight=useRef(false);
 const combined=wishes;
 const snapshot=useRef<Snapshot>({phase,start:0,fromTree,hue:color,paused,tree:null,target:''});
 const fallbackTree=useMemo(()=>({
   position(id:string){
     const bead=Array.from(stage.current?.querySelectorAll<HTMLButtonElement>('.still .bead')??[]).find(el=>el.dataset.id===id);
     if(!bead)return;
     const r=bead.getBoundingClientRect();
     return {x:r.x+r.width/2,y:r.y+r.height/2,diameter:r.width};
   }
 }),[]);
 const getSnapshot=useCallback(()=>({...snapshot.current,tree:tree.current??fallbackTree}),[fallbackTree]);
 const dataRev=useRef(0);
 useEffect(()=>{
   let live=true;
   const refresh=async()=>{
      if(document.hidden)return;
      const rev=++dataRev.current;
      try{
        const data=await getWishes();if(!live||dataRev.current!==rev)return;
        setOffline(false);setCodesRequired(Boolean(data.codes));
        // Se l’augurio ricordato non esiste più (cancellato), si può scriverne uno nuovo.
        const mine=readOwnWish();
        if(rev===1&&mine&&!data.wishes.some(w=>w.id===mine)){rememberOwnWish('');setOwnId('');setRecent(r=>r===mine?'':r)}
        setWishes(prev=>prev.length===data.wishes.length&&prev.every((item,i)=>item.id===data.wishes[i].id)?prev:data.wishes);
      }catch{if(live&&dataRev.current===rev)setOffline(true)}
   };
   void refresh();const timer=setInterval(refresh,14000);
   document.addEventListener('visibilitychange',refresh);
   const change=()=>setReduced(motion.matches);motion.addEventListener('change',change);
   return ()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh);motion.removeEventListener('change',change)}
 },[]);
 useEffect(()=>{
   const n=wishes.length;
   if(seen.current>=0){const m=crossedMilestone(seen.current,n);if(m)setParty(m);else{const s=crossedMilestone(seen.current,n,SPARK);if(s)setSparks(s)}}
   if(n>0||seen.current>=0)seen.current=Math.max(seen.current,n);
 },[wishes]);
 const home=phase==='home',treeMode=phase==='tree';
 const still=paused||reduced;
 const modal=phase==='opening'||phase==='paper'||phase==='closing'||phase==='sending';
 // Senza il link personale della mail si può guardare l’albero ma non scrivere.
 const locked=codesRequired&&!code&&!ownId;
 useEffect(()=>{if(party&&!modal)[1047,1319,1568,2093].forEach((f,i)=>chimes.ring(f,i*.16,.7))},[party,modal,chimes]);
 useEffect(()=>{if(sparks&&!modal)[1568,2093].forEach((f,i)=>chimes.ring(f,i*.3,.5))},[sparks,modal,chimes]);
 const leaving=phase==='closing'||phase==='sending';
 const showTree=treeMode||phase==='sending'||(fromTree&&modal);
 const transition=(p:Phase)=>{start.current=performance.now();setPhase(p)};
 function open(wish?:SharedWish){
   if(modal||inflight.current)return;
   // Un solo augurio a persona: dopo l’invio la pergamena si riapre solo in lettura.
   if(!wish&&ownId){wish=own;if(!wish)return}
   if(!wish&&locked)return;
   list.current?.close();setFromTree(treeMode);
   origin.current=treeMode&&wish?(tree.current??fallbackTree).position(wish.id):undefined;
   setActive(wish);setError('');setColor(wish?.color??'cyan');
   setName(wish ? '' : nomeDaMail);setMessage('');setArrived(false);
   formId.current=crypto.randomUUID();lastAttempt.current='';
   transition('opening');
   chimes.ring(790,.10,.5);chimes.ring(1581,reduced||paused?.04:.5,.8);
 }
 function close(){
   if(inflight.current||leaving)return;
   if(phase==='opening'){setColor('cyan');transition(fromTree?'tree':'home');return}
   chimes.ring(659,reduced||paused?0:.78,.6);transition('closing')
 }
 function goTree(){
   setFromTree(true);setArrived(false);transition('tree');chimes.ring(880,0,.7)
 }
 function goHome(){
   setFromTree(false);setArrived(false);setActive(undefined);setColor('cyan');transition('home')
 }
 select.current=(id)=>{const entry=combined.find(w=>w.id===id);if(entry&&treeMode)open(entry)};
 useLayoutEffect(()=>{
   snapshot.current={phase,start:start.current,fromTree,hue:color,paused:paused||reduced,origin:origin.current,tree:tree.current,target:recent};
 });
 useEffect(()=>animateScene(stage.current!,getSnapshot),[getSnapshot]);
 useEffect(()=>{
   if(!treeHost.current)return;
   const fallback=()=>{tree.current?.destroy();tree.current=null;set3d(false)};
   try{
    tree.current=createTree(treeHost.current,id=>select.current(id),reduced,fallback);
    set3d(true);
   }catch{fallback()}
   return ()=>{tree.current?.destroy();tree.current=null}
 },[reduced]);
 useEffect(()=>{
   const t=tree.current;if(!t)return;
   t.enabled(showTree && phase!=='paper');
   t.update(combined.map(forTree),recent,phase==='sending'?recent:'');
 },[combined,showTree,phase,recent,reduced]);
 useEffect(()=>{tree.current?.auto(!paused&&!reduced,treeMode)},[paused,reduced,treeMode]);
 useLayoutEffect(()=>{
   if(modal&&!panel.current?.open)panel.current?.showModal();
   else if(!modal&&panel.current?.open)panel.current.close();
 },[modal]);
 useEffect(()=>{
   if(phase==='home'||phase==='tree'||phase==='paper')return;
   const time=duration[phase];
   const timeout=setTimeout(()=>{
     if(phase==='opening'){
       transition('paper');
       if(!active&&matchMedia('(pointer: fine)').matches)nameField.current?.focus({preventScroll:true})
     }else if(phase==='closing'){
       if(!fromTree)setColor('cyan');
       transition(fromTree?'tree':'home');
     }else{
       tree.current?.land(recent);setArrived(true);transition('tree');chimes.ring(1318,0,.7);chimes.ring(1975,.34,.36);
     }
   },reduced||paused?30:Math.max(1,time-(performance.now()-start.current)));
   return ()=>clearTimeout(timeout)
 },[phase,reduced,paused,fromTree,recent,active,chimes]);
 useEffect(()=>{
   if(start.current>0&&treeMode)treeTitle.current?.focus({preventScroll:true});
   if(start.current>0&&home)homeTitle.current?.focus({preventScroll:true});
 },[phase]);
 async function submit(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(inflight.current||phase!=='paper'||ownId)return;
   if(!name.trim()||!message.trim()){setError('Aggiungi il tuo nome e un pensiero.');return}
   const form=new FormData(e.currentTarget),attempt=JSON.stringify([name.trim(),message.trim(),color]);
   if(lastAttempt.current&&lastAttempt.current!==attempt)formId.current=crypto.randomUUID();
   lastAttempt.current=attempt;setError('');inflight.current=true;setSaving(true);
   try{
     const {wish}=await saveWish({id:formId.current,name:name.trim(),message:message.trim(),color,consent:form.has('consent'),website:String(form.get('website')||''),code:code||undefined});
     dataRev.current++;setOffline(false);
     setWishes(prev=>[...prev.filter(w=>w.id!==wish.id),wish]);setRecent(wish.id);
     rememberOwnWish(wish.id);setOwnId(wish.id);
     setArrived(false);transition('sending');chimes.ring(790,reduced||paused?0:.9,.8);
   }catch(err){
     if(err instanceof AlreadyWritten){
       const mine=err.wish;
       if(mine){setWishes(prev=>prev.some(w=>w.id===mine.id)?prev:[...prev,mine]);rememberOwnWish(mine.id);setOwnId(mine.id);setRecent(mine.id)}
       setError('Con questo invito è già stato acceso un augurio: lo trovi sull’albero.');
     }else setError('Salvataggio non riuscito. Il testo è ancora qui, riprova.')
   }
   finally{setSaving(false);inflight.current=false}
 }
 const choose=(key:Color)=>{setColor(key);chimes.ring(800+Object.keys(hues).indexOf(key)*104,0,.37)};
 const css={'--lacquer':enamels[color]} as CSSProperties;
 const welcome=(arrived||phase==='sending')&&recent?wishes.find(w=>w.id===recent):undefined;
 const own=ownId?wishes.find(w=>w.id===ownId):undefined;
 const treeCount=combined.length;
 return <div ref={stage} className={'experience '+(showTree?'with-tree ':'')+(fromTree?'from-tree ':'')+(paused||reduced?'paused ':'')+(modal?'is-focus':'')} data-scene={phase} style={css}>
  <div className="landscape" aria-hidden="true"/><div className="shade" aria-hidden="true"/>
  <div className="aurora" aria-hidden="true"/>
  <canvas className="weather" aria-hidden="true"/>
  <Paints/>
  {sparks>0&&!party&&!modal&&!paused&&!reduced&&<Fireworks value={sparks} done={()=>setSparks(0)}/>}
  {party>0&&!modal&&<Celebration value={party} still={paused||reduced} done={()=>setParty(0)}/>}
  {!modal&&!still&&!browsing&&<Guests key={visit.id} start={visit.i} delay={welcome&&visit.id===0?2700:0} ring={()=>chimes.ring(1175,0,.65)}/>}
  <dialog className="library surprises" ref={gallery} aria-labelledby="gallery-title" onClose={()=>setBrowsing(false)}>
    <div className="list-head"><h2 id="gallery-title">Gli amici dell’albero</h2><Control icon="close" label="Chiudi" click={()=>gallery.current?.close()}/></div>
    <Gallery choose={i=>{setVisit(v=>({i,id:v.id+1}));gallery.current?.close();chimes.ring(1046,0,.5)}}/>
  </dialog>
  <header className="header"><button className="brand" type="button" aria-label="Blazar Group, torna all’inizio" onClick={goHome}><img src="/assets/blazar-white.png" alt="Blazar Group"/></button>
    <nav aria-label="Controlli dell’esperienza">
      <button className="navlink" onClick={treeMode?goHome:goTree}><Icon name={treeMode?'orb':'pine'} size={19}/>{treeMode?'La pallina':<span>L’albero<span className="wide"> degli auguri</span></span>}</button>
      {!still&&<button type="button" className="control surprises-open" title="Gli amici dell’albero" aria-label="Gli amici dell’albero" onClick={()=>{setBrowsing(true);gallery.current?.showModal()}}><Icon name="gift" size={20}/></button>}
      {!reduced&&<Control label={paused?'Riprendi animazioni':'Pausa animazioni'} icon={paused?'play':'pause'} click={()=>setPaused(v=>!v)}/>}
      {typeof AudioContext!=='undefined'&&<Control label={audio?'Disattiva suoni':'Attiva suoni'} icon={audio?'audio':'mute'} click={()=>setAudio(chimes.toggle())}/>}
    </nav>
  </header>
  <main>
   <div className="anchor" aria-hidden="true"/>
   <section className="intro" aria-label="Blazar Tree of Wishes" inert={!home}>
    <div className="eyebrow">Blazar Group · Christmas 2026</div>
    <h1 ref={homeTitle} tabIndex={-1}>Tree of <span>Wishes</span></h1>
    <p className="payoff" key={home?'intro':'away'} aria-label={verses.join(' ')}>
      {verses.map((line,i)=><span key={line} aria-hidden="true" style={{animationDelay:i*7+'s'}}>{line}</span>)}
    </p>
    {ownId?<button className="cta" onClick={goTree}><Icon name="pine" size={22}/>Trova la tua luce sull’albero</button>
     :locked?<button className="cta" onClick={goTree}><Icon name="pine" size={22}/>Guarda l’albero degli auguri</button>
     :<button className="cta" onClick={()=>open()}><Icon name="feather" size={22}/>Accendi la tua luce</button>}
    <div className="signoff">Together, Bigger.</div>
   </section>
   <section className={welcome?'tree-view thankyou':'tree-view'} inert={!treeMode} aria-label="Albero tridimensionale degli auguri">
     <div className="tree-copy">
       <div className="tree-title">
         <div className="eyebrow">Natale 2026</div>
         <h2 tabIndex={-1} ref={treeTitle} className={welcome&&welcome.name.length>14?'long':''}>{welcome?<>Grazie, <span>{welcome.name}!</span></>:<>L’albero <span>degli auguri</span></>}</h2>
         {welcome?<div className="greeting">
           <p>Il tuo augurio ha acceso una nuova luce.</p>
           <p>È così che si costruisce qualcosa di grande.<br/>Una persona alla volta. Insieme.</p>
           <p className="from-us">Buon Natale e felice 2027 da tutta Blazar.</p>
         </div>:<p>{is3d?'Ruota l’albero e tocca una pallina per leggere il suo augurio.':'Scegli una pallina o apri la raccolta degli auguri.'}</p>}
       </div>
       <div className="tree-actions">
         {!welcome&&!ownId&&!locked&&<button className="cta" onClick={()=>open()}><Icon name="feather"/>Accendi la tua luce</button>}
         {!welcome&&locked&&<p className="invite-note">Per accendere la tua luce usa il link personale che hai ricevuto via email.</p>}
         <button className="collection" onClick={()=>list.current?.showModal()}><Icon name="book" size={18}/>Tutti gli auguri<span className="count" aria-label={treeCount+' auguri'}>{treeCount}</span></button>
         {(welcome??own)&&<button className="reread" onClick={()=>open(welcome??own)}>Rileggi il tuo augurio</button>}
       </div>
     </div>
     <div className="fir">
       <div className="tree-host" ref={treeHost}/>
       {!is3d&&<div className="still"><div className="branches">
         <img src="/assets/tree-still.webp" alt="Albero di Natale"/>
         {combined.slice(-branchSpots.length).reverse().map((w,i)=>{
           const [x,y]=branchSpots[i];
           return <button key={w.id} className="bead" data-id={w.id} aria-label={'Augurio di '+w.name}
             style={{'--hue':enamels[w.color],left:x+'%',top:y+'%',opacity:phase==='sending'&&recent===w.id?0:1} as CSSProperties}
             onClick={()=>open(w)}/>;
         })}
       </div></div>}
       {is3d&&<div className="rotate">
         <Control label="Ruota a sinistra" icon="prev" click={()=>tree.current?.rotate(-1)}/>
         <span>Ruota l’albero</span><Control label="Ruota a destra" icon="next" click={()=>tree.current?.rotate(1)}/>
       </div>}
     </div>
   </section>
   <div className="focus-halo" aria-hidden="true"/><div className="gold-thread" aria-hidden="true"/>
   <button className="bauble" type="button" aria-label="Apri la pallina di Natale" inert={!home} onClick={()=>open()}>
     <canvas className="bauble-gl" aria-hidden="true"/>
     <span className="fallback" aria-hidden="true"><span/><span/></span>
   </button>
   <canvas className="magic" aria-hidden="true"/>
   <dialog className="parchment" ref={panel} aria-labelledby="scroll-title" onCancel={e=>{e.preventDefault();close()}}>
     {modal&&<div className="scroll" data-state={leaving?'return':'unfold'}>
       <div className="paper">
        <button className="close" aria-label="Richiudi la pallina" onClick={close} disabled={saving||leaving}><Icon name="close"/></button>
        <div className="inset">
         {active?<div className="letter">
           <div className="eyebrow">Natale 2026</div>
           <h2 id="scroll-title">Un augurio da {active.name}</h2><blockquote>{active.message}</blockquote>
           <button className="seal" disabled={leaving} onClick={close}><Icon name="pine" size={18}/>Torna all’albero</button>
         </div>:<>
          <h2 id="scroll-title">Il tuo augurio</h2>
          <form onSubmit={submit}>
            <label>Il tuo nome<input name="name" ref={nameField} value={name} onChange={e=>setName(e.target.value)} maxLength={50} placeholder="Firma la pergamena" autoComplete="off" disabled={saving||leaving} required/></label>
            <label>Il tuo messaggio<textarea name="message" rows={3} value={message} onChange={e=>setMessage(e.target.value)} maxLength={200} placeholder="..." disabled={saving||leaving} required/><small>{message.length}/200</small></label>
            <fieldset disabled={saving||leaving}><legend>Colore della pallina · <span aria-live="polite">{hues[color]}</span><span className="preview" key={color} style={{'--hue':enamels[color]} as CSSProperties} aria-hidden="true"><i/></span></legend>
             <div className="swatches">{(Object.keys(hues) as Color[]).map(key=><button type="button" className="swatch" aria-label={hues[key]} title={hues[key]} aria-pressed={key===color} key={key} style={{'--hue':enamels[key]} as CSSProperties} onClick={()=>choose(key)} />)}</div>
            </fieldset>
            <label className="consent"><input type="checkbox" name="consent" disabled={saving||leaving} required/><span>Acconsento a pubblicare il mio nome e il mio messaggio sull’albero degli auguri.</span></label>
            <input className="trap" name="website" autoComplete="off" aria-hidden="true" tabIndex={-1}/>
            {error&&<p className="error" role="alert">{error}</p>}
            <button type="submit" className="seal" disabled={phase!=='paper'||saving}><Icon name="orb" size={19}/>{saving?'Salvataggio…':'Appendi la pallina'}</button>
          </form>
         </>}
        </div>
       </div>
       <div className="roller upper"/><div className="roller lower"/>
     </div>}
   </dialog>
   <dialog className="library" ref={list} aria-labelledby="all-wishes">
     <div className="list-head"><h2 id="all-wishes">Tutti gli auguri</h2><Control label="Chiudi" icon="close" click={()=>list.current?.close()}/></div>
     <div className="list-body">{[...combined].reverse().map(w=><button key={w.id} className="wish-row" onClick={()=>open(w)}>
       <span className="bead" style={{'--hue':enamels[w.color]} as CSSProperties}/><span><b>{w.name}</b><span>{w.message}</span></span><Icon name="next" size={16}/>
     </button>)}</div>
   </dialog>
  </main>
  <footer><span>© 2026 Blazar Group</span></footer>
  {offline&&<div className="offline" role="status">Gli auguri non sono disponibili al momento.</div>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>);
