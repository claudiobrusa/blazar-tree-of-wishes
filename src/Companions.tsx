import {useEffect,useRef,useState} from 'react';
import {Blazy,Bug} from './Friends';
import {duration,type Phase} from './effects';

// Personaggi che reagiscono al visitatore:
// Blazy accompagna l'apertura della pallina e porta il nuovo augurio sull'albero,
// il Bug di Natale ogni tanto prova a rubare una pallina dall'albero.
type Spot={x:number;y:number;diameter:number};
type Props={
 phase:Phase;target:string;still:boolean;
 locate:(id:string)=>Spot|undefined;pick:()=>string|undefined;ring:()=>void;
};
const compact=()=>innerWidth<=740||innerWidth/innerHeight<.8;
const size=(el:HTMLElement)=>el.getBoundingClientRect().width||100;
function at(el:HTMLElement,x:number,y:number,turn=0){
 const w=size(el);return `translate(${Math.round(x-w/2)}px,${Math.round(y-w*.54)}px) rotate(${turn}deg)`;
}
function current(el:HTMLElement){return getComputedStyle(el).transform}
// Porta l'elemento sopra la pergamena, che è una finestra modale nel top layer.
function raise(el:HTMLElement){
 const pop=el as HTMLElement&{showPopover?:()=>void;hidePopover?:()=>void};
 if(!pop.showPopover)return;
 try{if(el.matches(':popover-open'))pop.hidePopover?.();pop.showPopover()}catch{/* popover non supportato */}
}
function fly(el:HTMLElement,frames:Keyframe[],ms:number,easing='cubic-bezier(.45,.05,.3,1)'){
 el.getAnimations().forEach(a=>a.cancel());
 return el.animate(frames,{duration:ms,easing,fill:'forwards'});
}
function besideScroll(el:HTMLElement):Spot{
 const paper=document.querySelector('.parchment .scroll')?.getBoundingClientRect(),w=size(el);
 if(!paper||!paper.width)return {x:innerWidth*.78,y:innerHeight*.5,diameter:0};
 if(!compact()&&paper.right+w*1.1<innerWidth)return {x:paper.right+w*.62,y:paper.top+paper.height*.42,diameter:0};
 return {x:innerWidth-w*.5,y:Math.min(innerHeight-w*.6,paper.bottom+w*.08),diameter:0};
}

export function Companions({phase,target,still,locate,pick,ring}:Props){
 const bot=useRef<HTMLDivElement>(null),bug=useRef<HTMLButtonElement>(null);
 const [botOn,setBot]=useState(false),[bugOn,setBug]=useState(false),[caught,setCaught]=useState(0);
 const previous=useRef<Phase>(phase);

 // Blazy: apertura, pergamena, chiusura e consegna dell'augurio sull'albero.
 useEffect(()=>{
  const before=previous.current;previous.current=phase;
  const el=bot.current;if(!el||still){setBot(false);return}
  const timers:number[]=[];const later=(f:()=>void,ms:number)=>timers.push(window.setTimeout(f,ms));
  const off={x:innerWidth+size(el),y:innerHeight*.82};
  if(phase==='opening'){
   setBot(true);raise(el);
   const r=Math.min(innerWidth,innerHeight)*(compact()?.2:.27);
   const bauble={x:innerWidth/2+r,y:innerHeight*.5};
   fly(el,[{transform:at(el,off.x,off.y,-18)},{transform:at(el,(off.x+bauble.x)/2,innerHeight*.3,-8),offset:.55},{transform:at(el,bauble.x,bauble.y,6)}],duration.opening*.8);
  }else if(phase==='paper'){
   raise(el);const spot=besideScroll(el);
   fly(el,[{transform:current(el)},{transform:at(el,spot.x,spot.y)}],compact()?650:900);
  }else if(phase==='closing'){
   fly(el,[{transform:current(el)},{transform:at(el,off.x,off.y*.7,20)}],900,'ease-in');
   later(()=>setBot(false),950);
  }else if(phase==='sending'){
   raise(el);
   const goal=target?locate(target):undefined;
   const center={x:innerWidth/2+size(el)*.7,y:innerHeight*.46};
   const end=goal?{x:goal.x+goal.diameter*1.4+size(el)*.42,y:goal.y-size(el)*.1}:off;
   fly(el,[{transform:current(el)},{transform:at(el,center.x,center.y,-6),offset:.3},{transform:at(el,(center.x+end.x)/2,Math.min(center.y,end.y)-innerHeight*.12,8),offset:.62},{transform:at(el,end.x,end.y,-4)}],duration.sending);
  }else if(phase==='tree'&&before==='sending'){
   // Saluta accanto alla nuova pallina, poi riparte verso il cielo.
   const goal=target?locate(target):undefined;
   if(goal)fly(el,[{transform:current(el)},{transform:at(el,goal.x+goal.diameter*1.4+size(el)*.42,goal.y-size(el)*.1,-4)}],700);
   later(()=>{if(bot.current)fly(bot.current,[{transform:current(bot.current)},{transform:at(bot.current,innerWidth+size(bot.current),-size(bot.current),24)}],1300,'ease-in')},2300);
   later(()=>setBot(false),3700);
  }else setBot(false);
  return()=>timers.forEach(clearTimeout);
 },[phase,still,target,locate]);

 // Bug: ogni tanto, con l'albero in vista, prova a portarsi via una pallina.
 useEffect(()=>{
  if(phase!=='tree'||still){setBug(false);return}
  let timers:number[]=[];const later=(f:()=>void,ms:number)=>timers.push(window.setTimeout(f,ms));
  const heist=()=>{
   const el=bug.current,id=pick(),spot=id?locate(id):undefined;
   if(!el||!spot||spot.x<0||spot.x>innerWidth){later(heist,9000);return}
   setBug(true);
   const w=size(el),fromLeft=spot.x>innerWidth/2?false:true;
   const start={x:fromLeft?-w:innerWidth+w,y:Math.min(innerHeight-w*.6,spot.y+innerHeight*.25)};
   const grab={x:spot.x+(fromLeft?-1:1)*(spot.diameter+w*.32),y:spot.y};
   el.dataset.side=fromLeft?'left':'right';el.classList.remove('heist','fleeing');
   fly(el,[{transform:at(el,start.x,start.y)},{transform:at(el,grab.x,grab.y+w*.3),offset:.7},{transform:at(el,grab.x,grab.y)}],1800);
   later(()=>el.classList.add('heist'),1800);
   later(()=>{el.classList.remove('heist');el.classList.add('fleeing');fly(el,[{transform:current(el)},{transform:at(el,start.x,start.y-innerHeight*.2)}],1400,'ease-in')},4400);
   later(()=>{setBug(false);later(heist,16000+Math.random()*10000)},5900);
  };
  later(heist,9000+Math.random()*5000);
  return()=>{timers.forEach(clearTimeout);timers=[]};
 },[phase,still,locate,pick,caught]);

 function catchBug(){
  const el=bug.current;if(!el)return;
  ring();el.classList.remove('heist');el.classList.add('fleeing','tickled');
  fly(el,[{transform:current(el)},{transform:at(el,innerWidth*.5,-size(el)*1.4,-30)}],750,'cubic-bezier(.5,-.4,.7,1)');
  window.setTimeout(()=>{el.classList.remove('tickled');setBug(false);setCaught(n=>n+1)},800);
 }

 return <>
  <div ref={bot} className={'companion blazy-flight'+(botOn?' on':'')} aria-hidden="true" {...{popover:'manual'}}>
   <svg viewBox="0 0 130 140"><Blazy/></svg>
  </div>
  <button ref={bug} type="button" className={'companion bug-heist'+(bugOn?' on':'')} aria-label="Acchiappa il bug di Natale" title="Acchiappa il bug di Natale" tabIndex={bugOn?0:-1} onClick={catchBug}>
   <svg viewBox="0 0 130 140"><Bug/></svg>
  </button>
 </>
}
