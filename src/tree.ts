import * as T from 'three';
import { colors, type Wish } from './model';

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

export type TreeHandle = {
  update(wishes: Wish[], selected: string, arrival?: string): void;
  rotate(direction: number): void;
  auto(value: boolean): void;
  destroy(): void;
};
type Select = (id: string) => void;

export function createTree(host: HTMLElement, select: Select, reduced: boolean, lost: () => void): TreeHandle {
  const low = matchMedia('(max-width: 720px)').matches || navigator.hardwareConcurrency <= 4;
  const renderer = new T.WebGLRenderer({alpha:true,antialias:!low,powerPreference:'low-power'});
  let ratio = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.7);
  renderer.setPixelRatio(ratio);
  renderer.setClearColor(0,0);
  host.append(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden','true');
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36,1,.1,45);
  const root = new T.Group(); scene.add(root);
  const structure = new T.Group(); root.add(structure);
  const ornaments = new T.Group(); root.add(ornaments);
  const platform = new T.Group(); scene.add(platform);
  const tex = haloTexture();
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

  for (const [loops,phase,tint] of [[5.3,0,'#66cfff'],[6.4,2.18,'#ffc980']] as const) {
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
  const starGeo = new T.OctahedronGeometry(.25);
  star.add(new T.Mesh(starGeo,new T.MeshBasicMaterial({color:'#fff4d5'})));
  const cage = new T.Mesh(new T.OctahedronGeometry(.4),new T.MeshBasicMaterial({color:'#ffd99b',wireframe:true,transparent:true,opacity:.69}));
  cage.scale.set(.91,1.52,.91); star.add(cage,glow(tex,'#ffb35a',2.4,.77));
  for (const [x,y,z] of [[.72,0,0],[0,.66,0],[0,0,.7]]) {
    track(star,[new T.Vector3(-x,-y,-z),new T.Vector3(x,y,z)],'#fff0d6',.82);
  }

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
  let visible=true;
  const started=performance.now();
  const ray = new T.Raycaster(), cursor = new T.Vector2();

  function refresh(wishes: Wish[], selected: string, arrival = '') {
    active=selected;
    const shown = wishes.slice(0, low ? 48 : 84);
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
      if(ornamentsById.has(wish.id)) return;
      const favorite = index === 0;
      const height = favorite ? 2.48 : .56 + ((index*.618033+.09)%1)*4.02;
      const angle = favorite ? Math.PI/2 : index * 2.39996 + .42;
      const radius = 2.42*(1-height/5.49);
      const target = new T.Vector3(radius*Math.cos(angle),height,radius*Math.sin(angle));
      const group = new T.Group(); group.position.copy(target);
      const color=colors[wish.color];
      const body = new T.Mesh(ballGeo,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.3,
        roughness:.2,metalness:.04}));
      body.scale.setScalar(favorite ? .145 : .119); body.userData.wishId=wish.id;
      const cap = new T.Mesh(capGeo,capMat); cap.position.y=favorite ? .146 : .126;
      const aura = glow(tex,color,.9,.42);
      group.add(body,cap,aura); ornaments.add(group); ornamentsById.set(wish.id,{group,body,aura,target});
    });
    if(arrival && ornamentsById.has(arrival) && !reduced) {
      incoming=arrival; incomingAt=performance.now();
    }
    const selection = ornamentsById.get(selected);
    if(selection) {
      const desired = Math.atan2(selection.target.z,selection.target.x) - Math.PI/2;
      yaw += Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
      holdUntil=performance.now()+5500;
    }
    if(reduced) draw(performance.now());
  }

  function fit() {
    const width=host.clientWidth, height=host.clientHeight;
    if(!width || !height) return;
    renderer.setSize(width,height);
    camera.aspect=width/height;
    const distance=Math.max(10.55,7.63/camera.aspect);
    camera.position.set(0,4.0,distance);
    camera.lookAt(0,2.77,0);
    camera.updateProjectionMatrix();
    if(reduced) draw(performance.now());
  }
  function draw(now: number) {
    if(!visible) return;
    const gap=now-lastFrame; lastFrame=now;
    const delta=Math.min(gap,40)/1000;
    elapsed=(now-started)/1000;
    if(!reduced && elapsed>2.5) idleFrames=gap>34?idleFrames+1:Math.max(0,idleFrames-2);
    if(idleFrames>=25 && ratio>1) {
      ratio=1; renderer.setPixelRatio(1);
      renderer.setSize(host.clientWidth,host.clientHeight);
      clouds.forEach(p=>{p.material.uniforms.uRatio.value=1; p.geometry.setDrawRange(0,Math.floor(p.geometry.attributes.position.count*.66));});
      idleFrames=0;
    }
    if(spin && !dragging && now>holdUntil) yaw+=delta*.16;
    root.rotation.y=yaw;
    star.rotation.y=reduced ? .55 : elapsed*.38;
    structure.visible=reduced || elapsed>.27;
    for(const cloud of clouds) cloud.material.uniforms.uTime.value=reduced ? 1.45 : elapsed;
    clouds[0].material.uniforms.uAssembly.value=reduced ? 1 : Math.min(1,elapsed/1.35);
    ornaments.visible=reduced || elapsed>.55;
    for(const [id,orb] of ornamentsById) {
      const selected=id===active;
      const progress=id===incoming ? Math.min(1,(now-incomingAt)/1250) : 1;
      orb.group.position.copy(orb.target);
      orb.group.position.y+=Math.sin(Math.PI*progress)*1.48;
      if(progress<1) {
        orb.group.position.z+=(1-progress)*5.5;
        orb.group.position.x+=(1-progress)*2.1;
      }
      orb.group.scale.setScalar(progress<1 ? .24+.76*progress+Math.sin(progress*Math.PI)*.52 : selected ? 1.27 : 1);
      orb.aura.material.opacity=selected?.86:.33;
      orb.body.material.emissiveIntensity=selected?.7:.26;
    }
    if(incoming && now-incomingAt>1250) incoming='';
    renderer.render(scene,camera);
  }
  function loop(now: number) { draw(now); frame=requestAnimationFrame(loop); }
  const resize=new ResizeObserver(fit); resize.observe(host);
  const intersection=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting; if(visible && (reduced || wasHidden)) draw(performance.now());
    wasHidden=!visible;
  }); intersection.observe(host);
  const down = (e: PointerEvent) => {if(!e.isPrimary || e.button!==0) return; dragging=true; lastX=e.clientX; travel=0; canvas.setPointerCapture(e.pointerId);};
  const move = (e: PointerEvent) => {
    if(!dragging || !e.isPrimary) return;
    const delta=e.clientX-lastX; yaw+=delta*.012; travel+=Math.abs(delta); lastX=e.clientX;
    if(reduced) draw(performance.now());
  };
  const cancel = () => {dragging=false; holdUntil=performance.now()+1900;};
  const up = (e: PointerEvent) => {
    if(!dragging || !e.isPrimary) return;
    cancel(); if(travel>7) return;
    const rect=canvas.getBoundingClientRect();
    cursor.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(cursor,camera);
    const bodies=[...ornamentsById.values()].map(orb=>orb.body);
    const hit=ray.intersectObjects(bodies,false)[0];
    if(hit) { select(hit.object.userData.wishId); return; }
    const visibleOrbs=bodies.map(body=>{
      const projected=body.getWorldPosition(new T.Vector3()).project(camera);
      return {id:body.userData.wishId,z:projected.z,
        distance:Math.hypot((projected.x-cursor.x)*rect.width/2,(projected.y-cursor.y)*rect.height/2)};
    }).filter(orb=>orb.distance<18).sort((a,b)=>a.distance-b.distance || a.z-b.z);
    if(visibleOrbs[0]) select(visibleOrbs[0].id);
  };
  canvas.addEventListener('pointerdown',down); canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up); canvas.addEventListener('pointercancel',cancel);
  canvas.addEventListener('webglcontextlost',lost,{once:true});
  fit();
  if(!reduced) frame=requestAnimationFrame(loop);
  return {update:refresh,rotate(direction){yaw+=direction*.44;holdUntil=performance.now()+1900;draw(performance.now());},
    auto(value){spin=value;holdUntil=0;},
    destroy(){
      cancelAnimationFrame(frame);resize.disconnect();intersection.disconnect();
      const disposal=new Set<T.Material | T.BufferGeometry>();
      scene.traverse(o=>{
        if(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) disposal.add(o.geometry);
        if(o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points || o instanceof T.Sprite) disposal.add(o.material);
      });
      disposal.forEach(item=>item.dispose());tex.dispose();renderer.dispose();canvas.remove();
    }};
}
