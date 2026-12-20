import {Blazy,Gingerbread,Penguin,Snowman,Squirrel,Owl,Bear,Snow} from './Friends';
import {useEffect,useState} from 'react';
import './guests.css';

function Portrait({elf}:{elf:boolean}){
 const coat=elf?'url(#pine)':'url(#berry)';
 return <>
  <path d="M22 135Q27 90 60 93Q95 90 100 135" fill={coat}/>
  <path d="M50 104H72L63 118L57 118Z" fill="#ffda74"/>
  <circle cx="60" cy="124" r="4" fill="url(#bell)"/>
  {!elf&&<g className="waver">
    <path d="M85 115Q111 114 111 78" stroke="#a80f2a" strokeWidth="17" strokeLinecap="round" fill="none"/>
    <path d="M101 76Q87 62 94 60L101 64Q100 43 112 46Q125 49 117 74Z" fill="url(#berry)"/>
    <rect x="97" y="71" width="24" height="11" rx="5" fill="#fffae6"/>
    <path d="M111 53v12m-5-6h10m-9-4 8 8m-8 0 8-8" stroke="#ffe2aa" strokeWidth="1.5"/>
  </g>}
  <g className="head">
   {elf?<><path d="M28 66Q6 48 10 60Q13 85 34 85M91 67Q116 43 111 63Q108 84 89 84" fill="#ffae79"/>
   <path d="M23 79Q20 26 60 34Q102 27 96 87L78 95L36 95Z" fill="#702b1b"/></>:<path d="M21 71Q9 89 28 99Q33 115 50 114Q60 126 80 110Q102 108 97 82L95 56H24Z" fill="url(#ice)"/>}
   <ellipse cx="60" cy="71" rx="34" ry="31" fill="url(#skin)"/>
   {elf&&<path d="M27 67Q19 30 66 31Q102 38 93 71L78 50Q79 58 61 63L64 53Q49 65 34 60L31 74Z" fill="#9a391b"/>}
   {[40,80].map(x=><ellipse key={x} cx={x} cy="80" rx="7" ry="4" fill="#f06457" opacity=".6"/>)}
   {elf?<><path d="M40 65L52 69M68 69L80 65" stroke="#712210" strokeLinecap="round" strokeWidth="3.5"/><path d="M54 91Q60 85 66 91" stroke="#812720" strokeWidth="2.8" strokeLinecap="round" fill="none"/></>:<>
   <path d="M37 64Q44 57 51 62M69 62Q78 57 84 64" fill="none" stroke="#fff9e6" strokeWidth="6" strokeLinecap="round"/>
   <path d="M27 71Q31 87 49 87H79Q87 87 94 71Q108 105 59 115Q18 110 27 71" fill="url(#ice)"/>
   <ellipse cx="60" cy="91" rx="9" ry="8" fill="#802636"/><path d="M53 94Q60 90 67 94Q60 103 53 94" fill="#ff8377"/>
   <path d="M60 79Q49 73 32 91Q49 98 60 87Q72 98 89 91Q74 73 60 79" fill="#fffdf3"/>
   </>}
   <g className="eyes">{[46,74].map(x=><g key={x}><ellipse cx={x} cy={elf?75:70} rx="3.2" ry="4.3" fill="#241428"/><circle cx={x+1} cy={elf?73:68} r="1" fill="white"/></g>)}</g>
   {!elf&&<g fill="none" stroke="#ad711d" strokeWidth="1.6"><circle cx="45" cy="74" r="9"/><circle cx="75" cy="74" r="9"/><path d="M54 74Q60 70 66 74"/></g>}
   <ellipse cx="60" cy={elf?81:79} rx={elf?5:9} ry={elf?3:6} fill="url(#nose)"/>
   <g className="cap">
    <path d="M23 52Q26 6 62 9Q85 8 108 44L85 35L94 51Z" fill={coat}/>
    <path d="M27 47Q35 16 63 13Q41 20 40 46" fill="#fff" opacity=".15"/>
    <circle cx="107" cy="44" r="11" fill={elf?'url(#bell)':'url(#ice)'}/>
    <path d="M25 51Q58 40 93 51" fill="none" stroke={elf?'#ffbf39':'#fff9ec'} strokeWidth="15" strokeLinecap="round"/>
    <path d="M58 19L60 27L67 29L60 31L58 39L56 31L49 29L56 27Z" fill="#ffe5a0"/>
   </g>
  </g>
  {elf&&<g className="arms"><path d="M34 110L77 121M86 110L44 121" stroke="#074737" strokeWidth="13" strokeLinecap="round"/><circle cx="43" cy="121" r="7" fill="#e24234"/><circle cx="76" cy="120" r="7" fill="#e24234"/></g>}
  <path d="M0 139Q14 120 46 130Q67 132 83 126Q111 120 130 139Z" fill="url(#ice)"/>
 </>
}
function Deer(){
 return <g className="gallop">
  <path d="M32 77Q2 79 6 57Q16 66 32 65" fill="url(#ice)"/>
  {[0,1,2,3].map(i=><g key={i} className={'leg leg'+i} transform={'translate('+(i<2?32:75)+' 82)'}>
    <g><path d="M0 0L-8 18L-21 25" stroke={i%2?'#b56534':'#703021'} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M-18 25L-24 28" stroke="#321830" strokeWidth="9" strokeLinecap="round"/></g>
  </g>)}
  <path d="M22 80Q19 58 52 63Q80 66 84 43L98 50Q94 103 53 95Q25 95 22 80" fill="url(#fur)"/>
  <path d="M91 57Q71 77 82 88Q97 78 98 59" fill="#ffdfa1"/>
  <g fill="#ffe3ad"><circle cx="34" cy="71" r="2"/><circle cx="40" cy="76" r="2"/><circle cx="48" cy="70" r="2"/></g>
  <g className="deerhead">
   <path d="M85 37Q65 22 73 6M71 23L58 14M70 16L64 3M100 35Q115 20 106 5M109 19L120 10" stroke="#eac17d" fill="none" strokeWidth="5" strokeLinecap="round"/>
   <path d="M84 33Q55 21 62 36Q68 48 79 44" fill="#b56036"/>
   <path d="M73 40Q74 19 96 24Q110 23 114 45Q120 65 91 61Q72 59 73 40" fill="url(#fur)"/>
   <ellipse cx="108" cy="51" rx="17" ry="11" fill="#ffdfaa"/>
   <path d="M107 53q6 6 11-2" stroke="#683120" strokeWidth="2" fill="none"/>
   <ellipse cx="94" cy="40" rx="4" ry="5" fill="#211626"/><circle cx="95" cy="38" r="1.5" fill="white"/>
   <circle cx="120" cy="43" r="8" fill="url(#berry)"/><circle cx="118" cy="40" r="2.5" fill="#fff9df"/>
   <path d="M77 54L98 66" stroke="#c82038" strokeWidth="8" strokeLinecap="round"/><circle cx="94" cy="70" r="6" fill="url(#bell)"/>
  </g>
 </g>
}
function Package(){
 return <><Snow/>
  <g className="jack"><g transform="translate(18 0) scale(.73)"><Portrait elf/></g></g>
  <rect x="17" y="79" width="96" height="54" rx="7" fill="url(#berry)"/>
  <rect x="56" y="80" width="18" height="53" fill="url(#bell)"/>
  <path d="M37 95v20m-10-10h20m-17-7 14 14m-14 0 14-14m48 7v14m-7-7h14" stroke="#ffe2a3" strokeWidth="2"/>
  <g className="boxLid">
   <path d="M65 72C18 69 36 29 65 72C95 27 112 69 65 72" fill="none" stroke="#ffcd5c" strokeWidth="8"/>
   <rect x="9" y="68" width="112" height="19" rx="4" fill="url(#berry)" stroke="#ffac7b" strokeWidth="2"/>
   <rect x="54" y="68" width="22" height="19" fill="url(#bell)"/>
  </g>
 </>
}
function Sleigh(){
 return <>
  <g className="gallop">
   <path d="M89 85Q150 126 197 61M86 90Q156 115 189 59" stroke="#ffe1a0" fill="none" strokeWidth="2"/>
   <g transform="translate(14 12) scale(.63)"><Portrait elf={false}/></g>
   <path d="M26 94v18m50-18v18M6 112H99Q121 108 111 97" fill="none" stroke="#ffd076" strokeWidth="5" strokeLinecap="round"/>
   <path d="M4 63Q44 100 105 74L90 99H21Z" fill="url(#berry)" stroke="#ffcc72" strokeWidth="4"/>
   <path d="M59 83v14m-7-7h14" stroke="#fff5c3" strokeWidth="3"/>
   <g className="parcel"><rect x="4" y="49" width="31" height="27" rx="3" fill="url(#pine)"/><path d="M20 49v27M4 60h31" stroke="#ffd679" strokeWidth="5"/></g>
  </g>
  <g transform="translate(127 7) scale(.78)"><Deer/></g>
 </>
}
const cast=[
 ['robot','Blazy','Aiuta Blazy a riaccendere le luci'],
 ['ginger','Pan di zenzero','Fai ballare l’omino di pan di zenzero'],
 ['penguin','Pinguino','Fai scivolare il pinguino'],
 ['santa','Babbo Natale','Saluta Babbo Natale'],
 ['deer','Renna','Fai saltare la renna'],
 ['snowman','Pupazzo di neve','Recupera la carota'],
 ['squirrel','Scoiattolo','Gioca con lo scoiattolo'],
 ['owl','Gufo','Sveglia il gufo'],
 ['package','Regalo','Apri il regalo'],
 ['elf','Elfo','Stuzzica l’elfo'],
 ['sleigh','Slitta','Fai volare un regalo'],
 ['bear','Orsetto','Fai soffiare l’orsetto']
] as const;
export function Paints(){
 return <svg style={{position:'absolute',height:0,width:0,pointerEvents:'none'}} aria-hidden="true">
   <defs>
    {[['berry','#ff5544','#9d0427'],['pine','#27bb85','#034337'],['ice','#fffefd','#b3cff0'],
    ['skin','#ffe1b5','#e68b5c'],['bell','#fffab5','#e68c0d'],['nose','#ffb278','#ee5547'],['fur','#e9994c','#813920'],
    ['visor','#284972','#050e27'],['cobalt','#468eff','#133aaa'],['purple','#f060db','#6526af'],['plume','#c38753','#663734']]
    .map(([id,a,b])=><radialGradient id={id} key={id} cx=".38" cy=".29" r=".75"><stop stopColor={a}/><stop offset="1" stopColor={b}/></radialGradient>)}
    <radialGradient id="breath"><stop stopColor="#e9faff" stopOpacity=".93"/><stop offset=".54" stopColor="#e2f5ff" stopOpacity=".65"/><stop offset="1" stopColor="#d5faff" stopOpacity="0"/></radialGradient>
   </defs>
 </svg>
}
function Actor({index,live=false,tapped=false}:{index:number;live?:boolean;tapped?:boolean}){
 const role=cast[index][0];
 function draw(){
  switch(role){
   case 'robot':return <Blazy/>;
   case 'ginger':return <Gingerbread/>;
   case 'penguin':return <Penguin/>;
   case 'deer':return <Deer/>;
   case 'santa':return <Portrait elf={false}/>;
   case 'elf':return <Portrait elf/>;
   case 'bear':return <Bear/>;
   case 'owl':return <Owl live={live}/>;
   case 'squirrel':return <Squirrel/>;
   case 'package':return <Package/>;
   case 'sleigh':return <Sleigh/>;
   case 'snowman':return <Snowman/>;
  }
 }
 return <svg className={tapped?'tickled':''} viewBox={role==='sleigh'?'0 0 236 140':'0 0 130 140'} aria-hidden="true">
   {draw()}
   {tapped&&Array.from({length:10},(_,i)=><g key={i} transform={'rotate('+36*i+' 65 72)'}><path className="popStar" fill="#ffe9a9" d="M65 11l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z"/></g>)}
  </svg>
}
export function Gallery({choose}:{choose:(index:number)=>void}){
 return <div className="guest-list">{cast.map(([role,label],i)=><button type="button" className={role} key={role} onClick={()=>choose(i)}>
  <Actor index={i}/>{label}
 </button>)}</div>
}
export function Guests({start,delay,ring}:{start:number;delay:number;ring:()=>void}){
 const [step,set]=useState(delay?-1:start),[repeat,react]=useState(0);
 const index=step<0?start:step%cast.length;
 const [role,,name]=cast[index];
 useEffect(()=>{
   const timer=setTimeout(()=>{react(0);set(n=>n<0?start:n+1)},step<0?delay:role==='deer'||role==='sleigh'?9500:8400);
   return()=>clearTimeout(timer)
 },[step,start,delay,role]);
 if(step<0)return null;
 return <button type="button" className={'guest '+role} key={step} onClick={()=>{react(n=>n+1);ring()}} aria-label={name} title={name}>
  <Actor index={index} live key={repeat} tapped={repeat>0}/>
 </button>
}

