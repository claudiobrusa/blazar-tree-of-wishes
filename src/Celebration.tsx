import { edition } from './edition';
import { useEffect, useMemo, type CSSProperties } from 'react';
import './celebration.css';

const colors=['#ffd877','#ff4a5a','#ffffff','#7fd8ff','#f2b45c','#ff8a96'];

export function Celebration({value,still,done}:{value:number;still:boolean;done:()=>void}){
  const pieces=useMemo(()=>Array.from({length:still?0:90},(_,i)=>({
    left:(i*37.3)%100, delay:(i%15)*.22+(i%3)*.07, dur:3.6+(i%7)*.45, size:6+(i%4)*3,
    color:colors[i%colors.length], drift:((i*53)%60)-30, spin:(i%2?1:-1)*(360+(i%5)*140), round:i%3===0
  })),[still]);
  const bursts=useMemo(()=>still?[]:[[18,30,0],[78,24,.6],[50,14,1.2],[30,62,1.9],[72,58,2.5],[12,48,3.2],[88,44,3.8]],[still]);
  useEffect(()=>{const t=setTimeout(done,still?9000:11000);
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')done()};addEventListener('keydown',key);
    return ()=>{clearTimeout(t);removeEventListener('keydown',key)}},[done,still]);
  return <div className={'celebration'+(still?' still':'')} role="status" aria-live="assertive" onClick={done}>
    <div className="party-veil" aria-hidden="true"/>
    {bursts.map(([x,y,d],i)=><span key={'b'+i} className="burst" aria-hidden="true"
      style={{left:x+'%',top:y+'%',animationDelay:d+'s','--c':colors[i%colors.length]} as CSSProperties}>
      {Array.from({length:12},(_,j)=><i key={j} style={{'--a':j*30+'deg'} as CSSProperties}/>)}
    </span>)}
    {pieces.map((p,i)=><span key={i} className={'confetto'+(p.round?' round':'')} aria-hidden="true" style={{left:p.left+'%',
      animationDelay:p.delay+'s',animationDuration:p.dur+'s',width:p.size,height:p.round?p.size:p.size*1.6,background:p.color,
      '--drift':p.drift+'vw','--spin':p.spin+'deg'} as CSSProperties}/>)}
    <div className="party-card">
      <div className="party-eyebrow">Che festa!</div>
      <div className="party-number">{value}</div>
      <div className="party-title">auguri accesi sull’albero</div>
      <p className="party-line">Una luce alla volta, insieme abbiamo fatto qualcosa di grande.</p>
      <p className="party-sign">{edition.partySign}</p>
      <button type="button" className="party-close" onClick={done}>Continua</button>
    </div>
  </div>;
}

export function Fireworks({value,done}:{value:number;done:()=>void}){
  useEffect(()=>{const t=setTimeout(done,5200);return ()=>clearTimeout(t)},[done,value]);
  const spots=[[22,18,0],[70,12,.45],[46,26,.9],[84,30,1.35],[12,34,1.8],[60,8,2.3]];
  return <div className="fireworks" aria-hidden="true">
    {spots.map(([x,y,d],i)=><span key={i} className="burst" style={{left:x+'%',top:y+'%',animationDelay:d+'s','--c':colors[i%colors.length]} as CSSProperties}>
      {Array.from({length:12},(_,j)=><i key={j} style={{'--a':j*30+'deg'} as CSSProperties}/>)}
    </span>)}
    <div className="sparks-note" role="status">{value} auguri accesi!</div>
  </div>;
}
