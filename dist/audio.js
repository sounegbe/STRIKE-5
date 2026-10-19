// Original synthesised stadium audio; no external samples or microphone access.
export class MatchAudio {
 constructor(){this.ctx=null;this.enabled=false;this.volume=.55;this.kicks=new Map();this.score=0;this.phase='ready';this.fouls=0;this.footAt=0;this.cheerUntil=0;this.lastMatch=null;}
 async enable(){const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return false;try{if(!this.ctx){this.ctx=new Audio();this.master=this.ctx.createGain();this.master.gain.value=this.volume;this.master.connect(this.ctx.destination);const buffer=this.ctx.createBuffer(1,this.ctx.sampleRate*3,this.ctx.sampleRate),data=buffer.getChannelData(0);let smooth=0;for(let i=0;i<data.length;i++){smooth=.96*smooth+.04*(Math.random()*2-1);data[i]=smooth*3;}this.noise=buffer;this.crowd=this.ctx.createBufferSource();this.crowd.buffer=buffer;this.crowd.loop=true;const filter=this.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1250;this.crowdGain=this.ctx.createGain();this.crowdGain.gain.value=0;this.crowd.connect(filter).connect(this.crowdGain).connect(this.master);this.crowd.start();}await this.ctx.resume();this.enabled=true;this.master.gain.setTargetAtTime(this.volume,this.ctx.currentTime,.06);return true;}catch{return false;}}
 setVolume(value){this.volume=Math.max(0,Math.min(1,value));if(this.ctx)this.master.gain.setTargetAtTime(this.enabled?this.volume:0,this.ctx.currentTime,.06);}
 mute(){this.enabled=false;if(this.ctx)this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.05);}
 output(gain,pan=0){const node=this.ctx.createGain();node.gain.value=gain;if(this.ctx.createStereoPanner){const p=this.ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));node.connect(p).connect(this.master);}else node.connect(this.master);return node;}
 tone(freq,to,duration,gain,pan=0,type='sine',delay=0){if(!this.enabled||!this.ctx)return;const t=this.ctx.currentTime+delay,osc=this.ctx.createOscillator(),amp=this.output(0,pan);osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(Math.max(1,to),t+duration);amp.gain.setValueAtTime(gain,t);amp.gain.exponentialRampToValueAtTime(.001,t+duration);osc.connect(amp);osc.start(t);osc.stop(t+duration+.02);osc.onended=()=>amp.disconnect();}
 burst(gain,duration,pan=0){if(!this.enabled||!this.ctx)return;const t=this.ctx.currentTime,src=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),amp=this.output(0,pan);src.buffer=this.noise;filter.type='highpass';filter.frequency.value=400;amp.gain.setValueAtTime(gain,t);amp.gain.exponentialRampToValueAtTime(.001,t+duration);src.connect(filter).connect(amp);src.start(t,Math.random()*2,duration);src.onended=()=>amp.disconnect();}
 kick(shot,pan){this.tone(shot?155:115,42,.13,shot?.62:.42,pan);this.burst(shot?.3:.16,.07,pan);}
 whistle(){this.tone(2250,2450,.32,.10,0,'sine');this.tone(2600,2380,.20,.07,0,'sine',.38);}
 update(match,dt,camera){
  if(match!==this.lastMatch){this.lastMatch=match;this.score=match.score[0]+match.score[1];this.phase='ready';this.fouls=match.stats.fouls;this.kicks.clear();for(const p of match.players)this.kicks.set(p.id,p.kickSerial);}
  for(const p of match.players){if(p.kickSerial!==(this.kicks.get(p.id)??0)){if(!match.paused&&match.phase==='playing'){let pan=(p.y/600-.5)*1.6;if(camera){const side=(p.x/20-25-camera.position.x);pan=Math.max(-.8,Math.min(.8,side/30));}this.kick(p.kickType==='shot',pan);}this.kicks.set(p.id,p.kickSerial);}
  }
  const score=match.score[0]+match.score[1];if(score>this.score){this.cheerUntil=(this.ctx?.currentTime||0)+3;this.tone(440,660,.5,.08);this.burst(.4,.7);}this.score=score;
  if(match.phase!==this.phase){if(['playing','halftime','finished'].includes(match.phase))this.whistle();this.phase=match.phase;}
  if(match.stats.fouls>this.fouls)this.whistle();this.fouls=match.stats.fouls;
  if(!this.ctx||!this.enabled)return;
  const active=!match.paused&&['playing','restart'].includes(match.phase),cheer=this.ctx.currentTime<this.cheerUntil;
  this.crowdGain.gain.setTargetAtTime(match.paused?.025:cheer?.42:active?.14:.07,this.ctx.currentTime,.3);
  const p=match.primary(),speed=Math.hypot(p.vx,p.vy);this.footAt-=dt;if(active&&speed>25&&this.footAt<=0){this.tone(80,36,.05,.06);this.burst(.035,.03);this.footAt=speed>130?.23:.31;}
 }
 dispose(){this.crowd?.stop();this.ctx?.close();}
}
