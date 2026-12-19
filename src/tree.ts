import * as T from 'three';
import type { Wish } from './model';
import { enamels } from './jewel';

const TAU = Math.PI * 2;
const gold = new T.Color('#ffd49c');
const ice = new T.Color('#7bdbff');
const deep = new T.Color('#2387fb');
const white = new T.Color('#ebf4ff');

function randomSeed(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function particles(count: number, kind: 'tree' | 'stars' | 'ground', ratio: number) {
  const rand = randomSeed(kind === 'tree' ? 1138 : kind === 'stars' ? 49 : 329);
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const details = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const index = i * 3;
    const t = rand();
    const theta = rand() * TAU;
    const mix = rand();
    let radius = (2.27 - 2.2 * t) * (0.32 + 0.68 * Math.pow(rand(), .31));
    radius *= .94 + .06 * Math.sin(t * 43 + theta * 3);
    let x = Math.cos(theta) * radius, y = t * 5 + .26, z = Math.sin(theta) * radius;
    const shade = mix > .978 ? gold : mix > .91 ? white : mix > .53 ? ice : deep;
    if (kind === 'stars') {
      x = (rand() - .5) * 13; y = (rand() - .2) * 10; z = -2 - rand() * 5;
    }
    if (kind === 'ground') {
      radius = 2.9 * Math.sqrt(rand()); x = Math.cos(theta) * radius; z = Math.sin(theta) * radius; y = .04;
    }
    position.set([x,y,z], index);
    color.set([shade.r,shade.g,shade.b], index);
    details.set([rand(), rand(), rand()], index);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(position,3));
  geo.setAttribute('shade',new T.BufferAttribute(color,3));
  geo.setAttribute('detail',new T.BufferAttribute(details,3));
  const mat = new T.ShaderMaterial({
    uniforms:{uTime:{value:0},uAssembly:{value:kind === 'tree' ? 0 : 1},uRatio:{value:ratio},
      uOpacity:{value:kind === 'tree' ? 1.15 : kind === 'stars' ? .53 : .42}},
    vertexShader:`
      attribute vec3 shade; attribute vec3 detail;
      uniform float uTime; uniform float uAssembly; uniform float uRatio;
      varying vec3 vTint; varying float vLight;
      void main(){
        float delay = smoothstep(detail.x*.35, 1., uAssembly);
        vec3 p = position + (1.-delay)*vec3((detail.y-.5)*8.,(detail.z-.35)*5.,(detail.x-.5)*8.);
        vec4 mv = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((1.1 + pow(detail.y, 4.)*6.) * 10. / -mv.z, 1., 10.) * uRatio;
        vTint = shade;
        vLight = (.49 + .51 * pow(abs(sin(uTime*.76+detail.z*35.)),2.)) * (.25 + .75 * delay);
      }`,
    fragmentShader:`
      uniform float uOpacity; varying vec3 vTint; varying float vLight;
      void main(){
        float d = length(gl_PointCoord-.5);
        float core = exp(-d*d*31.); float glow = exp(-d*d*11.)*.37;
        float a = (core+glow)*(1.-smoothstep(.35,.5,d))*vLight*uOpacity;
        gl_FragColor = vec4(vTint,a);
        #include <colorspace_fragment>
      }`,
    transparent:true, depthWrite:false, blending:T.AdditiveBlending
  });
  const result = new T.Points(geo,mat);
  result.frustumCulled = false;
  return result;
}

function track(parent: T.Group, points: T.Vector3[], color: string, opacity: number) {
  const material = new T.LineBasicMaterial({color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  parent.add(new T.Line(new T.BufferGeometry().setFromPoints(points), material));
}

function haloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(48,48,1,48,48,48);
  for (const [stop, opacity] of [[0,1],[.12,.66],[.34,.27],[.65,.065],[1,0]]) {
    g.addColorStop(stop,`rgba(255,255,255,${opacity})`);
  }
  ctx.fillStyle = g; ctx.fillRect(0,0,96,96);
  const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function glow(tex: T.Texture, color: string, size: number, opacity: number) {
  const sprite = new T.Sprite(new T.SpriteMaterial({map:tex,color,opacity,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending}));
  sprite.scale.setScalar(size);
  return sprite;
}

// Simplified gold leaf so the motif reads on a small ornament.
function decoratedGlaze(paint:string){
  const c=document.createElement('canvas');c.width=512;c.height=256;
  const g=c.getContext('2d')!;
  const lacquer=g.createLinearGradient(0,0,0,256);
  lacquer.addColorStop(0,'#2c2342');lacquer.addColorStop(.24,paint);lacquer.addColorStop(.58,paint);
  lacquer.addColorStop(.85,'#141830');lacquer.addColorStop(1,paint);
  g.fillStyle=lacquer;g.fillRect(0,0,c.width,c.height);
  g.strokeStyle='#ffe199';g.lineCap='round';
  for(let i=0;i<4;i++){
    g.save();g.translate(64+i*128,128);
    for(let arm=0;arm<6;arm++){
      g.rotate(Math.PI/3);g.beginPath();g.lineWidth=5;
      g.moveTo(0,0);g.lineTo(0,-39);g.moveTo(-10,-31);g.lineTo(0,-22);g.lineTo(10,-31);g.stroke();
    }
    g.restore();
  }
  for(const sign of [-1,1]){
    for(const dy of [59,69]){
      g.beginPath();g.lineWidth=dy===59?4:2;
      for(let x=0;x<=512;x++)g.lineTo(x,128+sign*(dy-6*Math.cos(x*TAU/128)));
      g.stroke();
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
  return map;
}

export type TreeHandle = {
  update(wishes: Wish[], selected: string, hidden?: string): void;
  position(id: string): {x:number;y:number;diameter:number}|undefined;
  land(id:string): void;
  enabled(on:boolean): void;
  rotate(direction: number): void;
  auto(value: boolean, rotating:boolean): void;
  destroy(): void;
};
type Select = (id: string) => void;

const HEADROOM=.24;

export function createTree(host: HTMLElement, select: Select, prefersReduced: boolean, lost: () => void): TreeHandle {
  let reduced=prefersReduced, hoverId='',clock=0;
  const low = matchMedia('(max-width: 720px)').matches || navigator.hardwareConcurrency <= 4;
  const renderer = new T.WebGLRenderer({alpha:true,antialias:!low,powerPreference:'low-power'});
  let ratio = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.7);
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(0,0);
  host.append(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'absolute',left:'0',bottom:'0',width:'100%',pointerEvents:'none'});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36,1,.1,45);
  const root = new T.Group(); scene.add(root);
  const structure = new T.Group(); root.add(structure);
  const ornaments = new T.Group(); root.add(ornaments);
  const platform = new T.Group(); scene.add(platform);
  const tex = haloTexture();
  const glazes = new Map<string,T.Texture>();
  const clouds = [
    particles(low ? 2750 : 5100,'tree',ratio),
    particles(low ? 145 : 310,'stars',ratio),
    particles(low ? 170 : 350,'ground',ratio)
  ];
  root.add(clouds[0]); scene.add(clouds[1],clouds[2]);

  for(let strand=0;strand<4;strand++) {
    const points = Array.from({length:390},(_,i) => {
      const t = i/389, angle = t*TAU*(strand===0 ? 5.3 : 6.4) + strand*2.18;
      const r = (2.39 - 2.32*t) * (.93 + .07*Math.sin(t*23+strand));
      return new T.Vector3(r*Math.cos(angle),.32+5.0*t,r*Math.sin(angle));
    });
    track(structure,points,strand===0?'#9aeaff':strand===1?'#e4ad68':'#3e94ed',strand === 0 ? .62 : .28);
  }

  for (const [loops,phase,tint] of [[5.3,0,'#66cfff'],[6.4,2.18,'#ffc980'],[5.85,4.24,'#ff3b4e']] as const) {
    const path = new T.CatmullRomCurve3(Array.from({length:140},(_,i)=>{
      const t=i/139, angle=t*TAU*loops+phase;
      const r=(2.39-2.32*t)*(.93+.07*Math.sin(t*23+(phase?1:0)));
      return new T.Vector3(r*Math.cos(angle),.32+5*t,r*Math.sin(angle));
    }));
    for (const [thickness, opacity] of [[.013,.65],[.046,.10],[.081,.04]]) {
      structure.add(new T.Mesh(new T.TubeGeometry(path,220,thickness,4,false),
        new T.MeshBasicMaterial({color:tint,opacity,transparent:true,depthWrite:false,
          blending:T.AdditiveBlending,side:T.DoubleSide})));
    }
  }
  const rng = randomSeed(339);
  for(let layer=0;layer<43;layer++) {
    const height=rng()*4.9+.3, a=rng()*TAU, r=2.26*(1-(height-.3)/5.02);
    const points = Array.from({length:5},(_,i) => {
      const d = .42 + i*.15, angle = a + i*.074;
      return new T.Vector3(Math.cos(angle)*r*d,height+Math.sin(i*.48)*.11,Math.sin(angle)*r*d);
    });
    track(structure,points,layer%6===0?'#e9c788':'#3f99dc',.32);
  }
  for(const [radius, opacity] of [[1.66,.25],[2.12,.5],[2.18,.34],[2.62,.47],[2.74,.22],[2.94,.18]]) {
    track(platform,Array.from({length:145},(_,i)=>new T.Vector3(radius*Math.cos(i/144*TAU),.03,radius*Math.sin(i/144*TAU))),
      radius===2.62?'#68d7ff':'#398fe5',opacity);
  }
  const ticks: T.Vector3[] = [];
  for(let i=0;i<96;i++) {
    const a=TAU*i/96;
    for(const r of [2.41,i%4===0 ? 2.53 : 2.47]) ticks.push(new T.Vector3(Math.cos(a)*r,.033,Math.sin(a)*r));
  }
  platform.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(ticks),new T.LineBasicMaterial({color:'#4cafff',transparent:true,opacity:.38})));
  const baseGlow = glow(tex,'#2ba5ff',4.6,.24); baseGlow.position.y=.12; baseGlow.scale.y=.7; platform.add(baseGlow);

  const star = new T.Group(); star.position.y=5.52; structure.add(star);
  const facets:number[]=[];
  for(let i=0;i<10;i++){
    const vertex=(j:number)=>{const a=j*Math.PI/5,r=j%2?.185:.44;return [r*Math.sin(a),r*Math.cos(a),0]};
    facets.push(0,0,.165,...vertex(i+1),...vertex(i));
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(facets,3));geo.computeVertexNormals();
  const tip=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#ffbb55',emissive:'#ffbc3e',emissiveIntensity:.37,roughness:.48,metalness:.34,side:T.DoubleSide}));
  const corona=glow(tex,'#ffa54d',2.45,.64);
  star.add(tip,corona);
  // Candle lights travel along the main spiral as a wish lands.
  const dots:number[]=[];
  for(let n=0;n<200;n++){
    const t=n/199,a=t*TAU*6.4+2.18;
    const r=(2.39-2.32*t)*(.93+.07*Math.sin(t*23+1));
    dots.push(r*Math.cos(a),.32+5*t,r*Math.sin(a));
  }
  const fairyGeometry=new T.BufferGeometry();
  fairyGeometry.setAttribute('position',new T.Float32BufferAttribute(dots,3));
  const fairies=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{t:{value:0},pixel:{value:ratio},wave:{value:-5}},
    vertexShader:`
    uniform float t;uniform float pixel;uniform float wave;varying float strength;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      float bloom=exp(-6.*abs(position.y-wave));
      strength=.60+.37*sin(61.*position.y+1.6*t)+bloom*2.;
      gl_PointSize=(12.+5.*strength+15.*bloom)*pixel*10./(-mv.z);
    }`,
    fragmentShader:`
    varying float strength;
    void main(){
      float r=length(gl_PointCoord-.5);
      float a=exp(-r*r*201.)+exp(-r*r*28.)*.32;
      gl_FragColor=vec4(1.,.72,.31,a*strength);
    }`
  });
  structure.add(new T.Points(fairyGeometry,fairies));
  const ballGeo = new T.SphereGeometry(1,low?14:22,low?10:16);
  const capGeo = new T.CylinderGeometry(.036,.054,.05,12);
  const capMat = new T.MeshStandardMaterial({color:'#ffde9e',metalness:.48,roughness:.36});
  const ornamentsById = new Map<string,{group:T.Group;body:T.Mesh<T.SphereGeometry,T.MeshStandardMaterial>;aura:T.Sprite;target:T.Vector3}>();
  const ambient = new T.HemisphereLight('#a5dbff','#273752',1.8);
  const key = new T.DirectionalLight('#fff0d5',3.3); key.position.set(-4,7,5);
  const rim = new T.DirectionalLight('#2bb8ff',2.2); rim.position.set(6,2,-3);
  scene.add(ambient,key,rim);
  let yaw=.19, spin=!reduced, active='', incoming='', incomingAt=0, frame=0, wasHidden=false;
  let dragging=false, travel=0, lastX=0, lastFrame=performance.now(), elapsed=0, holdUntil=0, idleFrames=0;
  let visible=true,enabled=true,hidden='', glide=0;
  let previousActive='',landedAt=-5000;
  const started=performance.now();
  const ray = new T.Raycaster(), cursor = new T.Vector2();

  function refresh(wishes: Wish[], selected: string, arrival = '') {
    active=selected;hidden=arrival;
    const shown = wishes.slice(-(low ? 48 : 100));
    if(selected && !shown.some(w=>w.id===selected)) {
      const found = wishes.find(w=>w.id===selected);
      if(found) shown.push(found);
    }
    const ids = new Set(shown.map(w => w.id));
    for (const [id, orb] of ornamentsById) {
      if(ids.has(id)) continue;
      ornaments.remove(orb.group); orb.body.material.dispose(); orb.aura.material.dispose(); ornamentsById.delete(id);
    }
    shown.forEach((wish,index) => {
      const prior=ornamentsById.get(wish.id);
      const favorite = index === 0;
      const height = favorite ? 2.48 : .56 + ((index*.618033+.09)%1)*4.02;
      const angle = favorite ? Math.PI/2 : index * 2.39996 + .42;
      const radius = 2.42*(1-height/5.49);
      const target = new T.Vector3(radius*Math.cos(angle),height,radius*Math.sin(angle));
      if(prior){prior.target.copy(target);return;}
      const group = new T.Group(); group.position.copy(target);
      const color=enamels[wish.color];
      if(!glazes.has(color))glazes.set(color,decoratedGlaze(color));
      const body = new T.Mesh(ballGeo,new T.MeshStandardMaterial({map:glazes.get(color),emissive:color,emissiveIntensity:.22,
        roughness:.21,metalness:.25}));
      body.rotation.y=angle-Math.PI/2+Math.PI/4;
      body.scale.setScalar(favorite ? .2 : .17); body.userData.wishId=wish.id;
      const cap = new T.Mesh(capGeo,capMat); cap.position.y=favorite ? .21 : .18;
      const aura = glow(tex,color,.9,.42);
      group.add(body,cap,aura); ornaments.add(group); ornamentsById.set(wish.id,{group,body,aura,target});
    });
    const selection = ornamentsById.get(selected);
    if(selection && (previousActive!==selected || hidden)) {
      const desired = Math.atan2(selection.target.z,selection.target.x) - Math.PI/2;
      yaw += Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));glide=0;
      root.rotation.y=yaw;
      holdUntil=performance.now()+6200;
    }
    previousActive=selected;
    if(reduced) draw(performance.now());
  }

  function position(id:string) {
    const orb=ornamentsById.get(id);if(!orb)return;
    const rect=canvas.getBoundingClientRect();
    const world=orb.target.clone().applyAxisAngle(new T.Vector3(0,1,0),yaw);
    camera.updateMatrixWorld();const v=world.clone().project(camera);
    const edge=world.clone().add(new T.Vector3(.2,0,0)).project(camera);
    return {x:rect.left+(v.x+1)*rect.width/2,y:rect.top+(1-v.y)*rect.height/2,diameter:Math.abs(edge.x-v.x)*rect.width};
  }

  function fit() {
    const width=host.clientWidth, height=host.clientHeight;
    if(!width || !height) return;
    // The canvas reaches above the host so the star's glow fades out instead of being cut.
    const head=Math.round(height*HEADROOM);
    renderer.setSize(width,height+head,false);
    canvas.style.height=(height+head)+'px';
    camera.aspect=width/height;
    const distance=Math.max(10.55,7.63/camera.aspect);
    camera.position.set(0,4.0,distance);
    camera.lookAt(0,2.77,0);
    camera.setViewOffset(width,height,0,-head,width,height+head);
    camera.updateProjectionMatrix();
    if(reduced) draw(performance.now());
  }
  function draw(now: number) {
    if(!visible || !enabled) return;
    const gap=now-lastFrame; lastFrame=now;
    const delta=Math.min(gap,40)/1000;
    elapsed=(now-started)/1000;
    if(!reduced)clock+=delta;
    if(!reduced && elapsed>2.5) idleFrames=gap>34?idleFrames+1:Math.max(0,idleFrames-2);
    if(idleFrames>=25 && ratio>1) {
      ratio=1; renderer.setPixelRatio(1);
      fit();
      clouds.forEach(p=>{p.material.uniforms.uRatio.value=1; p.geometry.setDrawRange(0,Math.floor(p.geometry.attributes.position.count*.66));});
      idleFrames=0;
    }
    if(spin && !dragging && now>holdUntil) yaw+=delta*.115;
    if(!dragging&&Math.abs(glide)>.0005){const step=glide*(1-Math.exp(-delta*8));yaw+=step;glide-=step;}
    root.rotation.y=yaw;
    star.rotation.y=-yaw+Math.sin(clock*.94)*.26;
    const after=(now-landedAt)/1000;
    const burst=reduced?0:Math.exp(-Math.pow((after-1.06)*4.,2));
    star.scale.setScalar(1+burst*.42);
    corona.material.opacity=.63+.6*burst+.1*Math.sin(clock*1.1);
    fairies.uniforms.t.value=clock;
    fairies.uniforms.wave.value=reduced?-5:after*5.25;
    structure.visible=reduced || elapsed>.27;
    for(const cloud of clouds) cloud.material.uniforms.uTime.value=clock;
    clouds[0].material.uniforms.uAssembly.value=reduced ? 1 : Math.min(1,elapsed/1.35);
    ornaments.visible=reduced || elapsed>.55;
    for(const [id,orb] of ornamentsById) {
      const selected=id===active,hovered=id===hoverId&&!dragging&&!reduced;
      orb.group.visible=id!==hidden;
      const bounce=id===incoming && !reduced ? Math.max(0,1-(now-incomingAt)/1250) : 0;
      orb.group.position.copy(orb.target);
      orb.group.rotation.z=bounce*Math.sin(bounce*10.)*.56;
      const size=(selected?1.32:1)+bounce*.26*Math.cos((1-bounce)*12)+(hovered?.22:0);
      orb.group.scale.setScalar(reduced||bounce>0?size:T.MathUtils.lerp(orb.group.scale.x,size,1-Math.exp(-delta*14)));
      orb.aura.scale.setScalar(selected?1.25+bounce*2:1.04);
      orb.aura.material.opacity=hovered?.95:selected?.78:.31;
      orb.body.material.emissiveIntensity=hovered?.63:selected?.40+bounce*.6:.10;
    }
    renderer.render(scene,camera);
  }
  function loop(now: number) { draw(now); if(enabled && !reduced)frame=requestAnimationFrame(loop); }
  const resize=new ResizeObserver(fit); resize.observe(host);
  const intersection=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting; if(visible && (reduced || wasHidden)) draw(performance.now());
    wasHidden=!visible;
  }); intersection.observe(host);
  const down = (e: PointerEvent) => {if(!e.isPrimary || e.button!==0) return; dragging=true;hoverId='';host.style.cursor='';glide=0; lastX=e.clientX; travel=0; host.setPointerCapture(e.pointerId);};
  const move = (e: PointerEvent) => {
    if(!e.isPrimary)return;
    if(!dragging){if(e.pointerType==='mouse'){hoverId=pick(e)||'';host.style.cursor=hoverId?'pointer':''}return}
    const delta=e.clientX-lastX; yaw+=delta*.012; travel+=Math.abs(delta); lastX=e.clientX;
    if(reduced) draw(performance.now());
  };
  const leave=()=>{hoverId='';host.style.cursor=''};
  const cancel = () => {dragging=false; holdUntil=performance.now()+1900;};
  const up = (e: PointerEvent) => {
    if(!dragging || !e.isPrimary) return;
    cancel(); if(travel>7) return;
    const id=pick(e);if(id)select(id);
  };
  function pick(e:PointerEvent):string|undefined {
    const rect=canvas.getBoundingClientRect();
    cursor.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(cursor,camera);
    const bodies=[...ornamentsById.values()].map(orb=>orb.body);
    const hit=ray.intersectObjects(bodies,false)[0];
    if(hit)return hit.object.userData.wishId;
    const visibleOrbs=bodies.map(body=>{
      const projected=body.getWorldPosition(new T.Vector3()).project(camera);
      return {id:body.userData.wishId,z:projected.z,
        distance:Math.hypot((projected.x-cursor.x)*rect.width/2,(projected.y-cursor.y)*rect.height/2)};
    }).filter(orb=>orb.distance<18).sort((a,b)=>a.distance-b.distance || a.z-b.z);
    return visibleOrbs[0]?.id;
  };
  host.addEventListener('pointerleave',leave);
  host.addEventListener('pointerdown',down); host.addEventListener('pointermove',move);
  host.addEventListener('pointerup',up); host.addEventListener('pointercancel',cancel);
  canvas.addEventListener('webglcontextlost',lost,{once:true});
  fit();
  if(!reduced) frame=requestAnimationFrame(loop);
  return {update:refresh,position,
    land(id){incoming=id;hidden='';incomingAt=landedAt=performance.now();holdUntil=incomingAt+5200;draw(incomingAt);},
    enabled(on){if(enabled===on)return;enabled=on;if(on){draw(performance.now());if(!reduced)frame=requestAnimationFrame(loop)}else cancelAnimationFrame(frame);},
    rotate(direction){if(reduced)yaw+=direction*.6;else glide+=direction*.64;holdUntil=performance.now()+1900;draw(performance.now());},
    auto(value,rotating){
      spin=value&&rotating;
      const stop=prefersReduced||!value;
      if(reduced===stop)return;
      reduced=stop;
      if(reduced){glide=0;cancelAnimationFrame(frame);draw(performance.now())}
      else if(enabled)frame=requestAnimationFrame(loop);
    },
    destroy(){
      host.removeEventListener('pointerleave',leave);
      host.removeEventListener('pointerdown',down);host.removeEventListener('pointermove',move);
      host.removeEventListener('pointerup',up);host.removeEventListener('pointercancel',cancel);
      canvas.removeEventListener('webglcontextlost',lost);
      cancelAnimationFrame(frame);resize.disconnect();intersection.disconnect();
      const disposal=new Set<T.Material | T.BufferGeometry>();
      scene.traverse(o=>{
        if(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) disposal.add(o.geometry);
        if(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points || o instanceof T.Sprite) disposal.add(o.material);
      });
      disposal.forEach(item=>item.dispose());tex.dispose();glazes.forEach(m=>m.dispose());renderer.dispose();canvas.remove();
    }};
}
