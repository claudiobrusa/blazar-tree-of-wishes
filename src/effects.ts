import type { Color } from './model';
import { jewel } from './jewel';
import type { TreeHandle } from './tree';

export type Phase='home'|'tree'|'opening'|'paper'|'closing'|'sending';
type Point={x:number;y:number;diameter:number};
export type Snapshot={
  phase:Phase;start:number;fromTree:boolean;hue:Color;paused:boolean;
  origin?:Point;target:string;tree:Pick<TreeHandle,'position'>|null;
};
export const duration={opening:1730,closing:1490,sending:2790};
const min=Math.min,max=Math.max,pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos;
const unit=(t:number)=>min(1,max(0,t));
const ease=(t:number)=>{const a=unit(t);return a*a*(3-2*a)};
const between=(t:number,a:number,b:number)=>ease((t-a)/(b-a));
const mix=(from:number,to:number,t:number)=>from+(to-from)*t;
const warm='#ffd07e';
type Light={x:number;y:number;vx:number;vy:number;decay:number;age:number;size:number;blue:boolean};
function lamp(rgb:string){
 const img=document.createElement('canvas');img.width=img.height=80;
 const c=img.getContext('2d')!,g=c.createRadialGradient(40,40,0,40,40,40);
 g.addColorStop(0,'#fffdec');g.addColorStop(.072,'#fff8cf');g.addColorStop(.145,rgb);
 g.addColorStop(.28,rgb+'65');g.addColorStop(.59,rgb+'1d');g.addColorStop(1,rgb+'00');
 c.fillStyle=g;c.fillRect(0,0,80,80);return img;
}
export function animateScene(stage:HTMLElement,current:()=>Snapshot){
 const snow=stage.querySelector<HTMLCanvasElement>('.weather')!,sparks=stage.querySelector<HTMLCanvasElement>('.magic')!;
 const fg=sparks.getContext('2d')!,bg=snow.getContext('2d')!;
 const golden=lamp('#ffb241'),silver=lamp('#8ed5ff');
 const mesh=stage.querySelector<HTMLCanvasElement>('.bauble-gl')!;
 const orb=stage.querySelector<HTMLElement>('.bauble')!,anchor=stage.querySelector<HTMLElement>('.anchor')!;
 const panel=stage.querySelector<HTMLElement>('.focus-halo')!;
 const thread=stage.querySelector<HTMLElement>('.gold-thread')!;
 const prefers=window.matchMedia('(prefers-reduced-motion: reduce)');
 const lost=()=>{stage.classList.add('soft-render');if(gem){gem.dispose();gem=undefined}};
 let gem:ReturnType<typeof jewel>|undefined;
 try{gem=jewel(mesh,lost)}catch{lost()}
 const particles:Light[]=[];
 let t=0,last=0,frame=0,left=0,top=0,diameter=0,w=0,h=0,hover=false;
 let mx=0,my=0,px=0,py=0,heat=0,orbitAngle=0;
 let burst=false,sealed=false,previous='',transitionAt=0,landed=0,lastTarget='',lastDraw=0,lastMode='';
 const started=performance.now();
 const rand=Math.random;
 const dots=Array.from({length:235},()=>({u:rand(),v:rand(),speed:.46+rand()**3*1.6,glow:rand(),a:rand()*tau}));
 const trail=Array.from({length:252},(_,i)=>({u:i/252,v:(rand()-.5)**3*1.4,d:.3+rand(),j:rand()}));
 function layout(){
   const b=anchor.getBoundingClientRect(),bounds=stage.getBoundingClientRect();w=stage.clientWidth;h=stage.clientHeight;
   left=b.left-bounds.left+b.width*.5;top=b.top-bounds.top+b.height*.5;diameter=b.width;
   const dpr=min(window.devicePixelRatio||1,w<650?1.55:1.3);
   for(const c of [snow,sparks]){
    c.width=Math.floor(w*dpr);c.height=Math.floor(h*dpr);c.getContext('2d')!.scale(dpr,dpr)
   }
   previous='';
 }
 const observer=new ResizeObserver(layout);observer.observe(stage);observer.observe(anchor);
 layout();
 const onMove=(e:PointerEvent)=>{
   mx=unit(e.clientX/w)*2-1;my=unit(e.clientY/h)*2-1;
   if(hover && !prefers.matches && !current().paused && particles.length<44){
     particles.push({x:e.clientX,y:e.clientY,vx:(rand()-.5)*18,vy:-15-rand()*45,decay:.35+rand()*.45,age:0,size:2.5+rand()*5,blue:rand()>.72})
   }
 };
 const enter=()=>hover=true,leave=()=>hover=false;
 window.addEventListener('pointermove',onMove,{passive:true});
 orb.addEventListener('pointerenter',enter);orb.addEventListener('pointerleave',leave);
 function illuminate(c:CanvasRenderingContext2D,x:number,y:number,d:number,alpha:number,ice=false){
   if(alpha<.005)return;c.globalAlpha=unit(alpha);c.drawImage(ice?silver:golden,x-d/2,y-d/2,d,d);
 }
 function burstAt(x:number,y:number,power:number,count:number){
   for(let i=0;i<count;i++){
    const a=rand()*tau,v=power*(.35+rand()*.84);
    particles.push({x:x+cos(a)*9,y:y+sin(a)*6,vx:cos(a)*v,vy:sin(a)*v*.78-33,decay:.46+rand()*1.14,age:0,size:4+rand()**2*20,blue:rand()>.81})
   }
 }
 function drift(dt:number,fade:number){
  bg.clearRect(0,0,w,h);
  for(let i=0;i<(w<620?123:228);i++){
   const p=dots[i];
   const puff=i%16===1;
   p.v=(p.v+dt*p.speed*(puff?8:16)/(h+24))%1;
   const x=p.u*(w+66)-33+sin(t*.38+p.a)*p.speed*13-px*6*p.speed;
   const y=p.v*(h+24)-12-py*4*p.speed;
   const alpha=(.44+.32*sin(p.a+t*p.speed))*(x<w*.47&&w>700?.6:1);
   if(puff||p.glow<.18)illuminate(bg,x,y,puff?16*p.speed:6*p.speed,alpha*(puff?.33:.8),p.glow>.08);
   else{bg.beginPath();bg.fillStyle='#effaff';bg.globalAlpha=alpha*.94;bg.arc(x,y,p.speed*(.6+.64*p.glow),0,tau);bg.fill()}
  }
  bg.globalAlpha=1;
  if(fade>0){
   const startX=w*.22+(t%14)*w*.45,startY=h*.09+(t%14)*h*.2;
   const glow=sin(min(1,(t%14)/.93)*pi)*fade*.63;
   if(glow>.01){
    const g=bg.createLinearGradient(startX,startY,startX-125,startY-55);g.addColorStop(0,'#fffad9');g.addColorStop(1,'#ffecb100');
    bg.globalAlpha=glow; bg.strokeStyle=g;bg.beginPath();bg.moveTo(startX,startY);bg.lineTo(startX-125,startY-55);bg.stroke();
    illuminate(bg,startX,startY,21,glow);bg.globalAlpha=1;
   }
  }
 }
 function orbit(x:number,y:number,r:number,strength:number){
  if(strength<.01)return;
  // A tilted ring with the near half passing in front of the sphere.
  for(let i=0;i<trail.length;i++){
    const p=trail[i],angle=orbitAngle+p.u*tau;
    const z=sin(angle),u=cos(angle)*r*(1.46+p.v),v=z*r*(.293+sin(t*.54)*.04)+p.v*r*.86;
    const dx=u*.958+v*.283,dy=v*.958-u*.283;
    const c=z>0?fg:bg,opacity=(.2+.67*(.5+.5*sin(p.j*57.+t*2.7)))*strength;
    const head=.5+.5*cos(p.u*tau);
    illuminate(c,x+dx,y+dy,(1.7+p.d*6.2+head**9*4.)*(.92+heat*.23),opacity*(.56+.56*head),p.j<.09)
  }
  for(let j=0;j<3;j++){
    const a=orbitAngle+j*2.094;
    const u=cos(a)*r*1.46,v=sin(a)*r*(.293+sin(t*.54)*.04);
    illuminate(sin(a)>0?fg:bg,x+u*.958+v*.283,y+v*.958-u*.283,18+sin(t+j)*8,strength*.87);
  }
  bg.globalAlpha=fg.globalAlpha=1;
 }
 function motion(now:number){
   const s=current(),reduced=prefers.matches||s.paused;
   const dt=min(.046,(now-(last||now))/1000);last=now;
   if(s.phase!==lastMode){
     const old=lastMode;lastMode=s.phase;transitionAt=now;
     if(s.phase==='tree'&&old==='sending'){landed=now;lastTarget=s.target;
       const target=s.tree?.position(s.target);
       if(target&&!reduced)burstAt(target.x,target.y,215,112)
     }else landed=0;
     sealed=false;burst=false;hover=false;
   }
   if(!reduced){t+=dt;orbitAngle+=dt*(.30+heat*.10)}
   px+=(mx-px)*(1-Math.exp(-dt*3.1));py+=(my-py)*(1-Math.exp(-dt*3.1));
   heat+=((hover&&s.phase==='home'&&!reduced?1:0)-heat)*(1-Math.exp(-dt*5.5));
   const age=(now-s.start)*.001;
   const intro=reduced?1:between((now-started)*.001,0,1.02);
   const still=s.phase==='paper'||s.phase==='home'||s.phase==='tree';
   if(reduced&&still&&previous===s.phase+s.hue&&particles.length===0&&now-transitionAt>940&&now-landed>1850)return;
   previous=s.phase+s.hue;
   const opening=s.phase==='opening',sealing=s.phase==='sending',closing=s.phase==='closing'||sealing;
   const centered=s.phase==='paper';
   let focus=opening?between(age,0,.62):centered||sealing?1:s.phase==='closing'?1-between(age,.87,1.49):0;
   let open=opening?between(age,.37,1.14):centered?1:closing?1-between(age,.38,1.03):0;
   let flash=opening?sin(pi*between(age,.16,1.26)):closing?sin(pi*between(age,.39,1.32)):0;
   if(reduced){focus=opening?1:closing?0:focus;open=opening?1:closing?0:open;flash=0}
   const lift=reduced?0:sin(t*1.24)*3.2;
   const d=min(w*.955,h*.455,406);
   const fromTree=s.fromTree&&s.phase!=='home'&&s.phase!=='tree';
   const orig=fromTree?(s.origin??{x:w*.5,y:h*.51,diameter:0}):{x:left+(reduced?0:sin(1.05*t)*5+px*4),y:top+lift-(1-intro)*42,diameter:diameter*(1+.042*heat)};
   let x=mix(orig.x,w/2,focus),y=mix(orig.y,h*.50,focus),size=mix(orig.diameter,d*(1-.06*open),focus);
   let alpha=s.phase==='tree'?0:intro;
   if(fromTree&&s.origin===undefined)alpha*=between(focus,.025,.5);
   const pointer=reduced?0:px+heat*(mx*1.15);
   const roll=reduced?0:(.032*sin(t*1.05)-pointer*.045)*(1-focus);
   let turn=pointer+sin(focus*pi)*.88;
   const flight=sealing?between(age,1.23,2.77):0;
   const goal=sealing&&s.target?s.tree?.position(s.target):undefined;
   fg.clearRect(0,0,w,h);
   drift(reduced?0:dt,1-focus);
   if(sealing&&flight>0){
     const tx=goal?.x??w*.5,ty=goal?.y??h*.52,endD=goal?.diameter??28;
     // Ease away from the equator only as the sphere shrinks, keeping the rim in frame.
     const arc=min(w*.218,240);
     const path=(p:number)=>({
       x:mix(w*.5,tx,p)+sin(p*tau)*arc*(1-p*.65)*(.60+.40*between(p,.02,.30)),
       y:mix(h*.5,ty,p)-sin(p*pi)*h*.218+sin(p*tau)*h*.064
     });
     const v=path(flight);x=v.x;y=v.y;
     size=mix(d,endD,1-Math.pow(1-flight,2.9));turn+=flight*17;
     if(!reduced){
       for(let i=1;i<76;i++){
         const p=flight-.0036*i;if(p<0)break;
         const q=path(p),radius=sin(i*1.78)*.19*i;
         const clearance=Math.hypot(q.x-x,q.y-y)-size*.48;
         illuminate(fg,q.x+cos(i*4.1)*radius,q.y+sin(i*2.9)*radius,6+18*(1-i/76),.76*(1-i/76)*between(clearance,-5,9),i%8===0)
       }
     }
   }
   if(!reduced&&opening&&age>.515&&!burst){burst=true;burstAt(x,y,size*1.17,125)}
   if(!reduced&&closing&&age>.948&&!sealed){sealed=true;burstAt(x,y,size*.84,86)}
   if(alpha>.004&&size>1){
    const ratio=size/400;
    orb.style.transform='translate3d('+(x-200)+'px,'+(y-200)+'px,0) scale('+ratio+')';
    orb.style.setProperty('--open',String(open));
    orb.style.opacity=String(alpha);
    orb.style.visibility='visible';
    const threadOpacity=(fromTree?0:1)*(1-between(focus,.04,.57))*alpha;
    thread.style.opacity=String(threadOpacity);
    if(threadOpacity>0){
      const endX=x-Math.sin(roll)*size*.62,endY=y-size*.627;
      thread.style.height=(endY+3)+'px';
      thread.style.transform='translateX('+left+'px) rotate('+Math.atan2(left-endX,endY)+'rad)';
    }
    const intensity=(.22+flash*.72+.28*heat);
    panel.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+(size/400)+')';panel.style.opacity=String(intensity*alpha);
    if(gem && (now-lastDraw>(still?30:14)||reduced)){
     gem.draw({x:turn,y,time:t,hue:s.hue,size,tilt:reduced?0:py,roll,open,flash});lastDraw=now;
    }
    orbit(x,y,size*.5,(1-focus)*alpha);
    if(flash>.001){
      illuminate(fg,x,y,size*2.6,flash*.82);
      fg.save();fg.translate(x,y);fg.scale(1,.069);illuminate(fg,0,0,size*3,flash*.91);fg.restore();
    }
   }else{orb.style.visibility='hidden';orb.style.opacity=thread.style.opacity=panel.style.opacity='0'}
   if(landed && !reduced&&now-landed<1600){
      const a=s.tree?.position(lastTarget);
      if(a){
        const p=unit((now-landed)/1200);
        illuminate(fg,a.x,a.y,235*(.7+p),.91*(1-p));
        fg.beginPath();fg.strokeStyle=warm;fg.globalAlpha=(1-p)**3;
        fg.arc(a.x,a.y,20+115*(1-(1-p)**3),0,tau);fg.stroke();
      }
   }
   for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.age+=dt;
      if(p.age>=p.decay||reduced){particles.splice(i,1);continue}
      p.vx*=Math.exp(-2.*dt);p.vy=p.vy*Math.exp(-dt*1.9)+dt*89;
      p.x+=dt*p.vx;p.y+=dt*p.vy;
      const life=1-p.age/p.decay;
      illuminate(fg,p.x,p.y,p.size*(life*.7+.4),life*.94,p.blue)
   }
   fg.globalAlpha=1;
 }
 function loop(now:number){
   frame=requestAnimationFrame(loop);
   if(document.hidden||now-last<14)return;
   motion(now);
 }
 frame=requestAnimationFrame(loop);
 return ()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('pointermove',onMove);orb.removeEventListener('pointerenter',enter);orb.removeEventListener('pointerleave',leave);gem?.dispose()}
}
