import type { Cue } from '../rules/fight'
import type { Profile } from '../rules/profile'

// Original 16-step arrangements. MIDI offsets relative to each bar's bass note.
// A voice is scheduled against the audio clock, never the simulation clock.
const arrangements=[
  {bpm:103,bars:[38,38,34,36,38,41,34,33],kick:[0,3,8,10],snare:[4,12],
   bass:[0,-1,-1,12,-1,-1,7,0,-1,0,12,-1,-1,7,10,-1],lead:[24,31,34,36,39,36,34,31]},
  {bpm:128,bars:[33,36,40,38,33,36,41,40],kick:[0,4,8,12],snare:[4,12],
   bass:[-1,-1,0,12,-1,-1,0,7,-1,-1,0,12,-1,-1,15,12],lead:[31,36,39,43,46,43,39,36]},
  {bpm:142,bars:[30,30,31,30,33,33,35,31],kick:[0,3,7,10,14],snare:[4,12,15],
   bass:[0,-1,12,0,-1,7,-1,0,0,-1,12,-1,13,-1,7,12],lead:[36,31,36,37,27,31,34,31]}
]
const hz=(n:number)=>440*2**((n-69)/12)
export class Score {
  private ctx?:AudioContext
  private master!:GainNode
  private music!:GainNode
  private fx!:GainNode
  private noise!:AudioBuffer
  private beat=0; private next=0; private track=-1
  private timer=0; private boss=false; private paused=false
  constructor(private options:Profile){}
  get state(){return this.ctx?.state??'locked'}
  unlock(){
    if(!this.ctx) {
      try{
        const c=this.ctx=new AudioContext({latencyHint:'interactive'})
        this.master=c.createGain();this.fx=c.createGain();this.music=c.createGain()
        const limiter=c.createDynamicsCompressor()
        limiter.threshold.value=-12; limiter.ratio.value=8; limiter.attack.value=.003; limiter.release.value=.14
        this.master.connect(limiter).connect(c.destination)
        this.music.connect(this.master);this.fx.connect(this.master)
        this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
        const data=this.noise.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
        this.volume()
      }catch{this.ctx=undefined;return}
    }
    if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})
  }
  volume(){
    const c=this.ctx;if(!c)return
    const o=this.options,t=c.currentTime
    this.master.gain.setTargetAtTime(o.mute?0:.83,t,.012)
    this.music.gain.setTargetAtTime((o.music/100)**2*(this.paused?.18:1.22),t,.04)
    this.fx.gain.setTargetAtTime((o.effects/100)**2,t,.01)
  }
  private note(at:number,freq:number,end:number,seconds:number,level:number,type:OscillatorType|'noise',
        music=false,cut=5200,attack=.004){
    const c=this.ctx;if(!c)return
    const env=c.createGain(),filter=c.createBiquadFilter()
    filter.type='lowpass';filter.frequency.value=cut;filter.Q.value=.62
    const g=env.gain
    g.setValueAtTime(0,at);g.linearRampToValueAtTime(level,at+attack)
    g.exponentialRampToValueAtTime(.0001,at+seconds)
    filter.connect(env).connect(music?this.music:this.fx)
    if(type==='noise'){
      const src=c.createBufferSource();src.buffer=this.noise;src.loop=true;src.connect(filter)
      if(freq){filter.type='bandpass';filter.frequency.setValueAtTime(freq,at);filter.frequency.exponentialRampToValueAtTime(end,at+seconds)}
      src.start(at,Math.random()*.55);src.stop(at+seconds+.01)
    }else{
      const o=c.createOscillator()
      o.type=type;o.frequency.setValueAtTime(freq,at)
      if(freq!==end)o.frequency.exponentialRampToValueAtTime(end,at+seconds*.73)
      o.connect(filter);o.start(at);o.stop(at+seconds+.012)
    }
  }
  private loop(){
    if(!this.ctx||this.track<0||this.paused)return
    const now=this.ctx.currentTime
    if(this.next<now-.25)this.next=now+.01
    const theme=arrangements[this.track], d=15/theme.bpm
    while(this.next<now+.12){
      const n=this.beat%16,bar=Math.floor(this.beat/16)%8
      const root=theme.bars[bar], at=Math.max(now,this.next)+(n%2===1 && this.track===0?.012:0)
      if(theme.kick.includes(n)||(this.boss && (n===6||n===14))){
        this.note(at,172,39,.26,.62,'sine',true)
        this.note(at,1720,258,.034,.18,'noise',true)
      }
      if(theme.snare.includes(n)){
        this.note(at,195,139,.145,.23,'triangle',true)
        this.note(at,4100,1290,.205,.32,'noise',true)
        this.note(at+.029,2400,2800,.08,.15,'noise',true)
      }
      if(n%2===0||this.boss||bar%4===3)
        this.note(at,10400,7000,n%4===2?.122:.054,n%4===0?.08:.135,'noise',true)
      const step=theme.bass[n]
      if(step>=0){
        const b=hz(root+step)
        this.note(at,b,b,.27,.28,'triangle',true)
        this.note(at,b+1.1,b,.20,.17,'sawtooth',true,this.boss?650:360)
      }
      if(n===0)for(const interval of [12,19,27,34]){
        const v=hz(root+interval)
        this.note(at,v,v+.85,2.32,.074,'sawtooth',true,670,.16)
        this.note(at,v*.998,v*.997,2.11,.05,'triangle',true,1000,.096)
      }
      if(n%2===0 && (bar%2 || n===6 || n===12 || this.boss)){
        const v=hz(root+theme.lead[n/2])
        this.note(at,v,v,d*2.25,.093,'triangle',true,1900)
        this.note(at+d*1.5,v,v,d*2.75,.046,'triangle',true,1400)
        if(this.boss)this.note(at+.015,v/2,v/2,d*1.95,.081,'square',true,1670)
      }
      this.beat++;this.next+=d
    }
  }
  start(stage:number){
    this.stop();this.track=stage;this.boss=false;this.paused=false;this.beat=0
    this.next=(this.ctx?.currentTime??0)+.02;this.volume();this.loop()
    this.timer=window.setInterval(()=>this.loop(),48)
  }
  stop(){window.clearInterval(this.timer);this.track=-1}
  pause(flag:boolean){
    this.paused=flag;this.volume()
    if(!flag)this.next=(this.ctx?.currentTime??0)+.05
  }
  blip(confirm=false){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.note(t,confirm?315:570,confirm?930:720,confirm?.18:.067,.17,'triangle')
    if(confirm)this.note(t+.03,842,853,.17,.07,'square')
  }
  fxCue(e:Cue){
    if(!this.ctx)return
    const t=this.ctx.currentTime, v=.94+Math.random()*.12
    switch(e.kind){
      case 'boss':
        this.boss=true
        for(const n of [55,82.4,110,165])this.note(t,n*.65,n,.88,.16,'sawtooth',false,1100,.07)
        break
      case 'slide':case 'spawn':case 'checkpoint':break
      case 'swing':
        if(e.label!=='shot')this.note(t,420*v,2100*v,.136,.126,'noise',false,3500,.045)
        break
      case 'muzzle':case 'shot':
        this.note(t,0,0,.22,.76,'noise',false,7500)
        this.note(t,170,43,.17,.56,'sine')
        this.note(t+.072,1565,882,.18,.26,'noise')
        this.note(t+.175,3695,2940,.09,.045,'sine');break
      case 'hurt':case 'hit': {
        const heavy=e.power>=21 || e.crit
        this.note(t,(heavy?155:231)*v,heavy?38:68,heavy?.26:.16,.68,'sine')
        this.note(t,0,0,heavy?.185:.085,.76,'noise',false,heavy?2960:4560)
        this.note(t+.018,580*v,179,heavy?.22:.12,.32,'noise')
        if(heavy)this.note(t+.025,128,60,.32,.17,'triangle')
        if(e.crit){this.note(t,1850,150,.155,.27,'sawtooth');this.note(t+.055,1396,1396,.41,.081,'sine')}
        break
      }
      case 'land':this.note(t,290,97,.19,e.power?.59:.19,'noise');break
      case 'break':
        for(let i=0;i<5;i++)this.note(t+i*.023,0,0,.088,.33,'noise',false,4100-i*690)
        this.note(t,205,32,.26,.24,'triangle');break
      case 'dash':case 'jump':
        this.note(t,280*v,2260,.22,.21,'noise',false,2700,.046);break
      case 'tell':
        if(e.power)this.note(t,480,660,.17,.102,'triangle');break
      case 'perfect':case 'collect':case 'go':
        for(const [j,n] of [73,80].entries()) this.note(t+.073*j,hz(n),hz(n),.21,.18,'triangle')
        break
      case 'counter':case 'focus':
        this.note(t,190,2300,.52,.42,'noise',false,2900,.2)
        for(const [j,n] of [38,50,57,62,65,69,74].entries())this.note(t+.038*j,hz(n),hz(n)*1.006,.56,.14,'sawtooth',false,1340)
        break
      case 'clear':case 'defeat':
        this.stop()
        for(const [i,n] of (e.kind==='clear'?[55,59,62,67,71,74,79]:[49,48,43,37]).entries()){
          this.note(t+i*.111,hz(n),hz(n),.85,.17,'square',false,1060)
          this.note(t+i*.111,hz(n-12),hz(n-12),1.05,.23,'triangle')
        }
        break
    }
  }
}
