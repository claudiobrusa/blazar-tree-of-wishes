import * as T from 'three';
import type { Color } from './model';

export const enamels:Record<Color,string>={
 gold:'#df8d26', cyan:'#1455a8', rose:'#bc1d3d', silver:'#9cb3d7', violet:'#7048bb',
 emerald:'#00945e',lagoon:'#02babe',plum:'#b033a0',coral:'#ff796a',copper:'#bd5923',pearl:'#fff2cb',midnight:'#21284c'
};
const tau=Math.PI*2;
const vertex=/* glsl */`
varying vec3 N;
varying vec3 P;
varying vec3 E;
void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 N=normalMatrix*normal;
 P=position;
 E=-v.xyz;
 gl_Position=projectionMatrix*v;
}`;
const metal=/* glsl */`
varying vec3 N;
varying vec3 P;
varying vec3 E;
uniform float time;
vec3 foil(float v) {
 float x=sin(v*10.+.5*sin(9.*v));
 float m=smoothstep(-.92,1.,x);
 return mix(vec3(.39,.17,.041),vec3(1.,.79,.39),m)+
 vec3(.32,.43,.63)*pow(m,9.)+vec3(.39,.27,.15)*pow(1.-m,8.);
}
void main(){
 vec3 n=normalize(N);
 vec3 r=reflect(-normalize(E),n);
 float stripe=sin(atan(P.z,P.x)*42.);
 vec3 c=foil(.77*r.x+.32*r.y+.28*r.z+.07*sin(time)+.021*stripe);
 c+=vec3(.49,.38,.2)*pow(max(0.,dot(n,normalize(vec3(-.6,.56,.45)))),8.);
 c*=.81+.19*smoothstep(-.6,.95,n.y)+.07*stripe;
 gl_FragColor=vec4(c,1.);
}`;
// The red channel is the gold leaf, the green channel is microscopic glitter.
// The equirectangular pattern moves with the two physical shells.
function gilding(){
 const map=document.createElement('canvas');map.width=3072;map.height=1536;
 const c=map.getContext('2d')!,mid=768,scale=1536/Math.PI;
 c.fillStyle='#000';c.fillRect(0,0,3072,1536);
 let seed=32676;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function dot(x:number,y:number,r:number){c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 c.fillStyle='#0f0';
 for(let i=0;i<38000;i++){
   c.globalAlpha=rng()**2;
   dot(rng()*3072,rng()*1536,.45+rng()**4*2.35);
 }
 c.globalAlpha=1;c.fillStyle=c.strokeStyle='#f00';c.lineJoin='round';c.lineCap='round';
 function line(w:number,...pts:number[]){c.lineWidth=w;c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke()}
 function diamond(x:number,y:number,w:number,h:number){c.beginPath();c.moveTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.lineTo(x-w,y);c.closePath();c.fill()}
 function flake(x:number,y:number,r:number,angle=0){
  c.save();c.translate(x,y);c.scale(r/100/Math.cos((y-mid)/scale),r/100);c.rotate(angle);
  for(let i=0;i<6;i++) {
   c.rotate(Math.PI/3);
   line(3.2,0,14,0,95);
   line(2.4,-8,12,0,34,8,12);
   line(2.3,-25,54,-7,42,0,48,7,42,25,54);
   line(2.9,-19,76,0,60,19,76);
   line(1.7,-9,85,0,76,9,85);
   diamond(0,94,3.8,8.5);dot(-19,76,2.4);dot(19,76,2.4);
   dot(-25,54,2.3);dot(25,54,2.3);
   c.save();c.rotate(Math.PI/6);line(1.55,0,10,0,33);
   diamond(0,37,2.7,6);dot(0,47,1.3);dot(0,54,.96);c.restore();
   line(2.4,-8.5,14.72,8.5,14.72);
   diamond(0,7.3,2.45,7.2);
  }
  c.restore();
 }
 for (let i=0;i<7;i++){
  const xx=1536+(i-3)*768;flake(xx,mid,227,0);
  flake(xx-370,mid-87,74,.24);flake(xx+371,mid+99,57,.16);
  for(const d of [-1,1]){
    flake(xx+148*d,mid+d*314,41,.25);flake(xx-176*d,mid+d*292,29,.26);
    for(let k=0;k<6;k++)diamond(xx-265+106*k,mid+d*(255+24*Math.sin(k*1.1)),4.8,8);
  }
 }
 for(const s of [-1,1]){
  for(const [dy,w] of [[355,2.5],[370,6],[393,2.5],[422,2]]){
   c.lineWidth=w;c.beginPath();
   for(let x=0;x<=3072;x+=2)c.lineTo(x,mid+s*(dy+Math.cos((x-1536)*tau/768)*42));c.stroke();
  }
  for(let i=0;i<192;i++){
   const x=i*16;const y=mid+s*(407+Math.cos((x-1536)*tau/768)*42);
   dot(x,y,i%4===0?4.7:2.6);
   if(i%4===0){diamond(x,y+s*41,7,16);dot(x,y+s*66,3)}
  }
  for(let j=0;j<16;j++){
   let x=j*192;c.beginPath();c.moveTo(x-96,mid+s*714);
   c.quadraticCurveTo(x,mid+s*355,x+96,mid+s*714);c.lineWidth=4;c.stroke();
  }
 }
 for(let i=0;i<1550;i++){
   const x=rng()*3072,y=rng()*1270+130,r=.75+rng()**5*5;
   if(Math.hypot((x+384)%768-384,y-mid)<236)continue;
   if(r>4.5)diamond(x,y,r*.75,r*1.4);else dot(x,y,r*.65);
 }
 const m=new T.CanvasTexture(map);m.wrapS=T.RepeatWrapping;m.anisotropy=4;return m;
}
const lacquer=/* glsl */`
varying vec3 N;
varying vec3 P;
varying vec3 E;
uniform vec3 ink;
uniform float time;
uniform float flash;
uniform float opened;
uniform sampler2D engrave;
uniform sampler2D hills;
uniform float loaded;
float sat(float t){return clamp(t,0.,1.);}
float light(vec2 a,vec2 size){vec2 s=a/size;return exp(-dot(s,s));}
float noise(vec2 p){return fract(sin(dot(p,vec2(12.58,78.72)))*4375.5);}
void main(){
 vec3 n=normalize(N),e=normalize(E),p=normalize(P);
 vec3 r=reflect(-e,n);
 float h=sat(dot(n,e));
 float edge=pow(1.-h,2.);
 vec2 uv=vec2(.5+atan(p.x,p.z)/6.2831853,.5+asin(p.y)/3.14159265);
 vec2 design=texture2D(engrave,uv).rg;
 float g=noise(floor(uv*vec2(4840.,2420.)));
 float a=.5+.5*sin(.91*time);
 float k=sat(dot(n,normalize(vec3(-.48,.76,.46))));
 vec3 back=vec3(.009,.021,.063);
 vec3 paint=mix(back,ink,.12+.84*pow(k,1.15));
 float inner=light(n.xy-vec2(.22,-.61),vec2(.62,.27));
 paint+=ink*(.085+.43*inner);
 vec2 st=vec2(.5+r.x*.44-.035*sin(.4*time),.54+.46*r.y);
 vec3 valley=texture2D(hills,st).rgb;
 paint+=loaded*valley*vec3(.40,.37,.31)*(.65+.6*edge);
 paint+=vec3(.016,.052,.11)*sin(2.3*n.x+n.y*3.+1.8);
 paint+=.075*(g-.48);
 float wave=.5+.5*sin(10.*p.x+4.*p.y+time*1.15);
 float sweep=light(vec2(p.x-.4*p.y-1.6*sin(time*.45),.0),vec2(.155,1.));
 float glitter=design.g*(.38+.58*wave+1.55*sweep);
 paint+=vec3(1.,.825,.54)*glitter;
 float ridges=sin(12.*n.x+6.*n.y+time*.87)*.38+.42;
 float high=sat(.49+ridges*.32+.15*k+.22*wave);
 vec3 leaf=mix(vec3(.67,.295,.043),vec3(1.12,.864,.443),high);
 leaf+=vec3(.36,.39,.62)*(pow(ridges,4.)+sweep+.46*pow(wave,7.));
 leaf+=(g-.42)*.28;
 vec3 c=mix(paint,leaf,design.r);
 c+=vec3(.19,.42,.8)*pow(1.-h,1.55);
 c+=vec3(.87,.75,.49)*pow(1.-h,6.);
 c+=vec3(.43,.64,.92)*light(n.xy-vec2(-.46,.56),vec2(.33,.31))*.49;
 vec2 xy=n.xy;
 float phi=.56;
 mat2 rot=mat2(cos(phi),-sin(phi),sin(phi),cos(phi));
 vec2 spot=rot*(xy-vec2(-.40+.028*sin(time*.61),.65));
 c+=vec3(.93,.92,.79)*light(spot,vec2(.184,.055))*.83;
 c+=vec3(1.,.99,.92)*light(spot,vec2(.075,.029))*.73;
 c+=vec3(.74,.87,1.)*light(spot-vec2(.254,-.01),vec2(.046,.025))*.8;
 c+=vec3(.85,.92,1.)*light(spot-vec2(-.077,.093),vec2(.085,.01))*.5;
 c+=vec3(1.,.72,.34)*pow(sat(dot(n,normalize(vec3(.88,.16,.29)))),46.)*.68;
 c+=vec3(.26,.65,1.)*pow(sat(dot(n,normalize(vec3(-.82,-.42,.34)))),60.)*.8;
 c+=vec3(.82,.74,.57)*light(vec2(length(xy)-.935,xy.y-.63),vec2(.014,.19))*.78;
 c+=vec3(.45,.48,.52)*light(vec2(length(xy)-.889,xy.x-.38),vec2(.008,.22))*step(xy.y,0.);
 for(int i=0;i<16;i++){
   float t=float(i);float gx=sin(84.61*t+1.)*.84;
   vec2 at=vec2(gx,.15*sin(t*24.4)-.14+.24*gx)+vec2(.035*sin(.5*time+t),.064*cos(.6*time+.6*t));
   float width=.008+.016*(cos(65.54*t)*.5+.5);
   float lum=light(xy-at,vec2(width))+.28*light(xy-at,vec2(width*3.4));
   c+=vec3(1.,.695,.32)*lum*(.36+.32*sin(t*16.76+time*.81))*smoothstep(.15,.55,abs(gx));
 }
 c+=vec3(1.,.665,.18)*flash*(.5+.5*wave)*exp(-9.*abs(p.y));
 c+=vec3(.98,.55,.13)*opened*exp(-16.*abs(p.y));
 gl_FragColor=vec4(c,1.);
}`;
export type JewelPose={x:number;y:number;size:number;open:number;flash:number;roll:number;tilt:number;time:number;hue:Color};
export function jewel(canvas:HTMLCanvasElement,lost:()=>void){
 const gl=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 gl.setClearColor(0,0);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.16,1.16,2.1,-2.1,.05,30);
 camera.position.set(0,0,8);
 const body=new T.Group(),lid=new T.Group(),cup=new T.Group();scene.add(body);body.add(lid,cup);
 const time={value:0},ink={value:new T.Color()},flash={value:0},opened={value:0},loaded={value:0};
 const image=new T.TextureLoader().load('/assets/alpi.webp',()=>{loaded.value=1});
 const pattern=gilding();
 const gold=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:metal,uniforms:{time}});
 const glass=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:lacquer,uniforms:{time,ink,flash,opened,engrave:{value:pattern},hills:{value:image},loaded}});
 const cavity=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:`
 varying vec3 P;uniform float flash;uniform float time;
 void main(){
   float v=length(P.xy),a=atan(P.y,P.x);
   float glint=pow(.5+.5*cos(a*7.+time*.7+v*4.),4.);
   float rim=exp(-92.*abs(v-.94))+.34*exp(-168.*abs(v-.895));
   vec3 tint=mix(vec3(1.,.90,.61),vec3(.43,.17,.03),smoothstep(.15,.96,v));
   tint+=vec3(.73,.56,.27)*glint*pow(v,3.)+rim*vec3(1.,.86,.52);
   tint+=vec3(.7,.57,.45)*flash*(1.-pow(v,2.));
   gl_FragColor=vec4(tint,1.);
 }`,uniforms:{flash,time},side:T.DoubleSide});
 function add(parent:T.Group,geom:T.BufferGeometry,material:T.Material,y:number){
   const mesh=new T.Mesh(geom,material);parent.add(mesh);mesh.position.y=y;return mesh;
 }
 function rim(parent:T.Group,radius:number,thickness:number,y:number){
   const ring=add(parent,new T.TorusGeometry(radius,thickness,10,104),gold,y);ring.rotation.x=Math.PI/2;return ring
 }
 for(const [side,object] of [[1,lid],[-1,cup]] as const){
  add(object,new T.SphereGeometry(1,104,52,0,tau,side===1?0:Math.PI/2,Math.PI/2),glass,0);
  const seal=add(object,new T.CircleGeometry(.998,96),cavity,side*.0025);
  seal.rotation.x=Math.PI/2;
  rim(object,.994,.0076,side*.004);
 }
 const cap=add(lid,new T.LatheGeometry([[.001,1.134],[.085,1.134],[.126,1.122],[.144,1.093],[.147,1.025],[.17,.993],[.165,.975]].map(([r,y])=>new T.Vector2(r,y)),96),gold,0);
 cap.material.side=T.DoubleSide;
 for(const [y,r,d] of [[.978,.16,.016],[1.013,.152,.012],[1.094,.139,.014],[1.117,.12,.011],[1.13,.091,.012]])rim(lid,r,d,y);
 for(let i=0;i<32;i++){
  const a=i/32*tau, bead=add(lid,new T.SphereGeometry(.014,7,7),gold,1.039);
  bead.position.x=.146*Math.cos(a);bead.position.z=.146*Math.sin(a);bead.scale.y=3.55;
 }
 add(lid,new T.TorusGeometry(.081,.012,12,48),gold,1.199).rotation.y=.34;
 let lastSize=0,stale=true,lastHue:Color|undefined;
 const aim=new T.Color();
 function draw(s:JewelPose){
   const width=Math.round(Math.min(958,Math.max(300,s.size*1.16*Math.min(2,window.devicePixelRatio||1)))/16)*16;
   if(lastSize!==width && (lastSize===0||width>lastSize)){
    gl.setSize(width,Math.round(width*4.2/2.32),false);lastSize=width
   }
   const t=s.time;
   if(s.hue!==lastHue){aim.set(enamels[s.hue]).convertLinearToSRGB();lastHue=s.hue}
   if(stale||time.value===t)ink.value.copy(aim);else ink.value.lerp(aim,.17);
   stale=false;
   time.value=t;flash.value=s.flash;opened.value=s.open;
   body.rotation.set(s.tilt*.24-.065,0,s.roll);
   const turn=s.x*.24+Math.sin(t*.57)*.117;
   lid.rotation.set(-s.open*.37,turn,-.055*s.open);
   cup.rotation.set(s.open*.31,turn,.04*s.open);
   lid.position.y=s.open*.755;cup.position.y=-s.open*.84;
   gl.render(scene,camera);
 }
 canvas.addEventListener('webglcontextlost',lost,{once:true});
 return {draw,dispose(){
  canvas.removeEventListener('webglcontextlost',lost);scene.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});
  glass.dispose();gold.dispose();image.dispose();pattern.dispose();cavity.dispose();gl.dispose();
 }}
}
