// Short synthesized glass sounds. On by default; the browser lets them play after the first tap or key.
const muteKey='blazar-wishtree-muted';
const readMuted=()=>{try{return localStorage.getItem(muteKey)==='1'}catch{return false}};
export class Chimes {
  audio?:AudioContext;
  enabled=!readMuted();
  gain?:GainNode;
  constructor(){
    if(typeof window==='undefined')return;
    const unlock=()=>{if(this.enabled)this.ensure();removeEventListener('pointerdown',unlock,true);removeEventListener('keydown',unlock,true)};
    addEventListener('pointerdown',unlock,true);addEventListener('keydown',unlock,true);
  }
  ensure(){
    if(typeof AudioContext==='undefined')return;
    if(!this.audio){
      this.audio=new AudioContext();
      this.gain=this.audio.createGain();
      this.gain.gain.value=this.enabled?.47:0;
      this.gain.connect(this.audio.destination);
    }
    if(this.audio.state==='suspended')void this.audio.resume();
  }
  toggle(){
    this.ensure();
    const a=this.audio;
    this.enabled=!this.enabled;
    try{localStorage.setItem(muteKey,this.enabled?'0':'1')}catch{/* archiviazione non disponibile */}
    if(a&&this.gain)this.gain.gain.setTargetAtTime(this.enabled?.47:0,a.currentTime,.018);
    if(this.enabled)this.ring(1054);
    return this.enabled;
  }
  ring(hz:number,delay=0,volume=1){
    if(!this.enabled)return;
    if(!this.audio)this.ensure();
    const a=this.audio;
    if(!a||!this.gain)return;
    if(a.state!=='running'){
      // Il primo tocco sblocca l'audio: il suono parte appena il browser lo consente, se non è passato troppo tempo.
      const asked=performance.now();
      void a.resume().then(()=>{if(performance.now()-asked<400)this.ring(hz,delay,volume)}).catch(()=>{});
      return;
    }
    const when=a.currentTime+delay;
    for(const [ratio,peak,sustain] of [[1,.14,1.9],[2.012,.045,1.2],[3.41,.016,.61],[5.49,.008,.28]]){
      const o=a.createOscillator(),g=a.createGain();
      o.frequency.value=hz*ratio;
      g.gain.setValueAtTime(.0001,when);
      g.gain.exponentialRampToValueAtTime(peak*volume,when+.018);
      g.gain.exponentialRampToValueAtTime(.0001,when+sustain);
      o.connect(g);g.connect(this.gain);o.start(when);o.stop(when+sustain+.01);
    }
  }
}
