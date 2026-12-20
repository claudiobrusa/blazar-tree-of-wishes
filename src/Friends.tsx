import {useEffect,useRef,useState} from 'react';
const ice='url(#ice)',ink='#071938',red='url(#berry)',gold='url(#bell)',blue='url(#cobalt)',fur='url(#fur)';
const cyan='#66faff';
function Eye({x,y,r=4}:{x:number,y:number,r?:number}){
 return <g><circle cx={x} cy={y} r={r} fill={ink}/><circle cx={x+r*.28} cy={y-r*.36} r={r*.3} fill="white"/></g>
}
export function Snow(){return <path d="M1 134Q25 124 55 130Q89 121 129 135Q65 144 1 134Z" fill={ice}/>}
function Scarf(){
 return <g><path d="M41 78Q17 62 3 82L9 90Q24 78 39 89" fill={red}/><path d="M13 75l5 11" stroke="#ffc550" strokeWidth="4"/>
 <path d="M34 77Q65 93 98 77" stroke={red} strokeWidth="12" strokeLinecap="round" fill="none"/>
 <path d="M43 75l-3 12m13-9-3 12" stroke="#ffda76" strokeWidth="4"/></g>
}
export function Blazy(){
 return <>
  <ellipse cx="64" cy="134" rx="35" ry="5" fill="#40d5ff" opacity=".35"/>
  <g className="floatBot">
   <path d="M51 112l12 22 14-22" fill={cyan} className="jet"/>
   <rect x="46" y="106" width="36" height="13" rx="6" fill={blue}/>
   <path d="M32 89Q18 89 16 107M89 89Q104 99 114 76" stroke="#dce8ff" strokeWidth="11" fill="none"/>
   <circle cx="16" cy="108" r="9" fill={blue}/>
   <rect x="34" y="69" width="59" height="44" rx="18" fill={ice} stroke="#ffffff"/>
   <circle cx="64" cy="96" r="13" fill={blue}/>
   <path d="M60 88v16h5q9-2 2-9q5-7-7-7Zm3 3q6 0 0 4Zm0 6q8 2 0 4Z" fill="white" fillRule="evenodd"/>
   <g className="botHead">
    <path d="M60 26V9" stroke="#c5eaff" strokeWidth="4"/>
    <circle cx="60" cy="9" r="6" fill={gold}/>
    <rect x="7" y="38" width="106" height="28" rx="10" fill={blue}/>
    <rect x="15" y="19" width="90" height="64" rx="27" fill={ice} stroke="white" strokeWidth="2"/>
    <rect x="23" y="28" width="74" height="45" rx="20" fill="url(#visor)" stroke="#77a6d9" strokeWidth="2"/>
    <path d="M30 46Q32 33 49 34" stroke="#81b5ec" strokeWidth="3" opacity=".58" fill="none" strokeLinecap="round"/>
    <g className="eyes" fill={cyan}><rect x="40" y="41" width="9" height="15" rx="5"/><rect x="71" y="41" width="9" height="15" rx="5"/></g>
    <path d="M54 60q6 7 12 0" fill="none" stroke={cyan} strokeWidth="3.2" strokeLinecap="round"/>
    <path d="M31 58h7m44 0h7" stroke="#fd8e94" strokeWidth="3" strokeLinecap="round"/>
   </g>
   <g className="repair">
    <path d="M109 65q0-5-5-11a14 14 0 1 1 22 0q-5 5-5 11Z" fill={gold} className="lamp"/>
    <path d="M113 63l-3-13 5 4 5-4-3 13" stroke="#fffeda" strokeWidth="2" fill="none"/>
    <rect x="108" y="63" width="14" height="8" fill="#485477" rx="2"/>
    <circle cx="115" cy="77" r="10" fill={blue}/>
    <path className="sparks" d="M116 22V10M134 29l8-10m-9 37 10 5m-6-20h12M98 26l-7-8" stroke="#ffe8a0" strokeWidth="4" strokeLinecap="round"/>
   </g>
  </g>
 </>
}
export function Bug(){
 return <g className="beetle">
   {[0,1].map(n=><g key={n} transform={n?'translate(130 0) scale(-1 1)':''}>
    <path d="M47 89H24v15H13M44 76H17V65H8M47 100H36v16H23" fill="none" stroke="#9befff" strokeWidth="5"/>
    <path className="wing" d="M52 72Q23 19 5 43Q-7 69 52 72Z" fill="#a2e8ff" fillOpacity=".62" stroke="#e1faff" strokeWidth="2"/>
   </g>)}
   <rect x="34" y="53" width="62" height="62" rx="25" fill="url(#purple)" stroke="#a988ff" strokeWidth="2"/>
   <path d="M66 74v40M46 41V19H35M83 42V19H96" stroke="#29154f" strokeWidth="5" fill="none"/>
   <g fill="#fadb74"><rect x="29" y="13" width="12" height="12" rx="2"/><rect x="90" y="13" width="12" height="12" rx="2"/></g>
   <path d="M29 43l9-10h54l9 10v27L91 80H39L29 70Z" fill="url(#visor)" stroke="#bd9aff" strokeWidth="3"/>
   <g className="eyes" fill="#b9ff6b"><path d="M39 45h7v5h10v11H45v-6h-6ZM91 45h-7v5H74v11h11v-6h6Z"/></g>
   <path d="M56 66v4h14v-5h6" fill="none" stroke="#b9ff6b" strokeWidth="3"/>
   <path stroke="white" strokeWidth="3" fill="none" d="M55 88l-7 7 7 6m20-13 7 7-7 6"/>
   {[0,1,2,3,4,5].map(i=><rect key={i} x={i%2?108+i:12-i} y={24+16*i} width="6" height="6" fill={i%2?cyan:'#ad80ff'} style={{animationDelay:i*.15+'s'}} className="pixel"/>)}
 </g>
}
export function Penguin(){
 return <><Snow/><g className="skater">
  <ellipse cx="45" cy="124" rx="18" ry="7" fill={gold}/><ellipse cx="87" cy="124" rx="18" ry="7" fill={gold}/>
  <ellipse cx="65" cy="89" rx="36" ry="36" fill={ink}/><ellipse cx="65" cy="97" rx="27" ry="26" fill={ice}/>
  <g className="flippers" fill="url(#visor)"><path d="M39 72Q6 83 11 109Q25 110 39 72M91 72Q129 85 120 109Q105 110 91 72"/></g>
  <g className="head">
   <ellipse cx="65" cy="52" rx="39" ry="35" fill="url(#visor)"/>
   <path d="M65 47Q45 21 34 49Q24 80 65 82Q106 80 97 49Q86 21 65 47" fill={ice}/>
   <g className="eyes"><Eye x={49} y={53} r={5}/><Eye x={81} y={53} r={5}/></g>
   <path d="M54 60Q65 53 76 60L65 69Z" fill={gold}/>
   <path d="M40 62h8m34 0h8" stroke="#ff9d9b" strokeLinecap="round" strokeWidth="5"/>
   <path d="M27 48C25 3 105 3 103 48" stroke="#ecb357" strokeWidth="6" fill="none"/>
   <ellipse cx="28" cy="47" rx="10" ry="15" fill={red}/><ellipse cx="102" cy="47" rx="10" ry="15" fill={red}/>
  </g><Scarf/>
 </g></>
}
export function Snowman(){
 return <><Snow/>
  <g className="snowBase"><ellipse cx="65" cy="99" rx="41" ry="34" fill={ice}/>
   <path d="M31 95L6 66M17 79L18 60M100 97L125 69M112 84L110 67" stroke="#935138" strokeWidth="5" fill="none" strokeLinecap="round"/>
   <circle cx="65" cy="100" r="4" fill={ink}/><circle cx="65" cy="114" r="4" fill={ink}/></g>
  <g className="snowTop"><circle cx="65" cy="53" r="32" fill={ice}/>
   <g className="eyes"><Eye x={52} y={49}/><Eye x={78} y={49}/></g>
   <path d="M51 63Q63 80 81 63" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" strokeDasharray=".1 7"/>
   <path d="M60 54Q61 48 68 51L100 56Q72 64 63 60Z" fill="#ff7c24" className="carrot"/>
   <g transform="rotate(-9 64 30)"><rect x="39" y="2" width="51" height="33" rx="6" fill="url(#visor)"/><rect x="39" y="19" width="51" height="9" fill={red}/><rect x="26" y="27" width="77" height="9" rx="5" fill={ink}/></g>
   <Scarf/>
  </g></>
}
export function Squirrel(){
 return <><Snow/>
  <path className="tail" d="M49 126Q2 127 4 74C5 23 62 30 48 61C43 72 26 59 30 71Q36 103 55 85Z" fill={fur} stroke="#f1b062" strokeWidth="2"/>
  <ellipse cx="68" cy="105" rx="28" ry="26" fill={fur}/><ellipse cx="70" cy="108" rx="16" ry="20" fill="#ffe1b3"/>
  <g className="sniff">
   <path d="M46 42Q38 -1 64 27L88 26Q115 -4 105 46Q130 91 72 89Q20 88 46 42" fill={fur}/>
   <path d="M50 38l-2-17 11 11M96 35l8-14-2 17" fill="#ffca99"/>
   <path d="M44 65Q49 50 74 64Q100 50 110 65Q107 91 74 89Q44 89 44 65" fill="#ffe4ba"/>
   <g className="eyes"><Eye x={58} y={51} r={6}/><Eye x={92} y={51} r={6}/></g>
   <path d="M68 61q8-5 16 0q-8 12-16 0" fill={ink}/><rect x="72" y="70" width="8" height="9" rx="2" fill="white"/>
  </g>
  <g className="loot"><rect x="107" y="91" width="10" height="11" rx="3" fill={gold}/><circle cx="112" cy="115" r="18" fill={red}/><path d="M112 103v24m-10-18 20 12m-20 0 20-12" stroke="#ffdf91" strokeWidth="2.5"/><ellipse cx="96" cy="113" rx="7" ry="9" fill={fur}/></g>
 </>
}
export function Owl({live}:{live:boolean}){
 const ref=useRef<SVGGElement>(null);
 const [asleep,sleep]=useState(false);
 useEffect(()=>{
  if(!live)return;
  let timer=window.setTimeout(()=>sleep(true),3100);
  const look=(e:PointerEvent)=>{
   sleep(false);clearTimeout(timer);timer=window.setTimeout(()=>sleep(true),2400);
   const el=ref.current;if(!el)return;
   const box=el.getBoundingClientRect();
   const angle=Math.atan2(e.clientY-box.y-box.height/2,e.clientX-box.x-box.width/2);
   el.style.transform='translate('+Math.cos(angle)*5+'px,'+Math.sin(angle)*5+'px)';
  };
  window.addEventListener('pointermove',look);return()=>{window.removeEventListener('pointermove',look);clearTimeout(timer)}
 },[live]);
 return <>
  <path d="M5 133Q55 113 128 126" stroke="#874927" fill="none" strokeWidth="10" strokeLinecap="round"/>
  <path d="M9 127Q62 108 126 121" stroke={ice} fill="none" strokeWidth="6" strokeLinecap="round"/>
  <ellipse cx="65" cy="86" rx="40" ry="38" fill="url(#plume)"/><ellipse cx="65" cy="96" rx="25" ry="26" fill="#efd4aa"/>
  <path d="M49 90l7 6 7-6m4 0 7 6 7-6m-23 13 7 6 7-6" fill="none" stroke="#b78261" strokeWidth="4"/>
  <path d="M42 117v8m8-9v8m30-8v8m8-7v8" stroke="#ffbb4a" strokeWidth="6" strokeLinecap="round"/>
  <g className={asleep?'dozing':'wise'}>
   <path d="M22 43L13 7L48 25Q65 19 82 25L117 7L108 43Q122 85 65 88Q8 85 22 43" fill="url(#plume)"/>
   {[44,86].map(x=><circle key={x} cx={x} cy="55" r="21" fill={gold} stroke="#fff3db" strokeWidth="7"/>)}
   {asleep?<path d="M31 55q13 13 26 0m16 0q13 13 26 0" fill="none" stroke={ink} strokeWidth="4"/>:<g ref={ref}><Eye x={44} y={55} r={12}/><Eye x={86} y={55} r={12}/></g>}
   <path d="M57 69L65 79L73 69L65 64Z" fill="#ff8719"/>
  </g>
 </>
}
export function Bear(){
 return <><Snow/>
  <ellipse cx="65" cy="104" rx="38" ry="29" fill={ice}/>
  <g className="bearHead">
   {[32,98].map(x=><circle key={x} cx={x} cy="35" r="11" stroke="#e0eefe" strokeWidth="9" fill="#c09299"/>)}
   <ellipse cx="65" cy="59" rx="45" ry="37" fill={ice}/>
   <g className="eyes"><Eye x={45} y={52} r={4.6}/><Eye x={85} y={52} r={4.6}/></g>
   <ellipse cx="65" cy="69" rx="20" ry="17" fill="white"/>
   <ellipse cx="65" cy="63" rx="10" ry="7" fill={ink}/><ellipse cx="65" cy="76" rx="4" ry="5" fill="#693e4d"/>
  </g>
  {[34,96].map(x=><g key={x}><ellipse cx={x} cy="109" rx="18" ry="21" fill={ice}/><ellipse cx={x} cy="114" rx="10" ry="8" fill="#cd8391"/>{[-8,0,8].map(dx=><circle key={dx} cx={x+dx} cy={dx?103:100} r="3" fill="#cd8391"/>)}</g>)}
  <circle cx="65" cy="77" r="32" fill="url(#breath)" className="fog"/>
 </>
}

export function Gingerbread(){
 const icing='#fffaf0';
 return <><Snow/><g className="ginger">
  <g className="gingerLegs">
   <path d="M50 96L40 128" stroke={fur} strokeWidth="19" strokeLinecap="round"/>
   <path d="M80 96L90 128" stroke={fur} strokeWidth="19" strokeLinecap="round"/>
   <path d="M34 124q6-5 12 0M84 124q6-5 12 0" stroke={icing} strokeWidth="3" fill="none" strokeLinecap="round"/>
  </g>
  <g className="gingerArmL"><path d="M44 72L17 60" stroke={fur} strokeWidth="17" strokeLinecap="round"/><path d="M15 53q-4 7 2 13" stroke={icing} strokeWidth="3" fill="none" strokeLinecap="round"/></g>
  <g className="gingerArmR"><path d="M86 72L113 60" stroke={fur} strokeWidth="17" strokeLinecap="round"/><path d="M115 53q4 7-2 13" stroke={icing} strokeWidth="3" fill="none" strokeLinecap="round"/></g>
  <ellipse cx="65" cy="84" rx="25" ry="27" fill={fur}/>
  <circle cx="65" cy="76" r="4.5" fill={red}/><circle cx="65" cy="89" r="4.5" fill="url(#pine)"/><circle cx="65" cy="102" r="4.5" fill={red}/>
  <g className="gingerHead">
   <circle cx="65" cy="40" r="25" fill={fur}/>
   <path d="M44 31q21-14 42 0" stroke={icing} strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray="4 5"/>
   <g className="eyes"><Eye x={56} y={39} r={4}/><Eye x={74} y={39} r={4}/></g>
   <ellipse cx="50" cy="49" rx="5" ry="3" fill="#ff8c8c" opacity=".7"/><ellipse cx="80" cy="49" rx="5" ry="3" fill="#ff8c8c" opacity=".7"/>
   <path d="M55 51q10 9 20 0" stroke={icing} strokeWidth="3.4" fill="none" strokeLinecap="round"/>
  </g>
  <path d="M65 64L52 57V71ZM65 64L78 57V71Z" fill={red}/><circle cx="65" cy="64" r="4" fill={gold}/>
 </g></>
}
