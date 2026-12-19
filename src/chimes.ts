// Short synthesized glass sounds, only after opting in.
export class Chimes {
  audio?:AudioContext;
  enabled=false;
  gain?:GainNode;
  toggle(){
    if(!this.audio){
      this.audio=new AudioContext();
      this.gain=this.audio.createGain();
      this.gain.connect(this.audio.destination);
    }
    const a=this.audio;void a.resume();
    this.enabled=!this.enabled;
    this.gain!.gain.setTargetAtTime(this.enabled?.47:0,a.currentTime,.018);
    if(this.enabled)this.ring(1054);
    return this.enabled;
  }
  ring(hz:number,delay=0,volume=1){
    const a=this.audio;
    if(!a||!this.enabled||!this.gain)return;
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
