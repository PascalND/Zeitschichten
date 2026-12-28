import type { State } from './sim.ts'
import { season, decoration } from './sim.ts'

export type Cue='select'|'build'|'road'|'remove'|'error'|'upgrade'|'season'|'arrival'|'age'
export type Bus='music'|'nature'|'effects'
type Settings=Record<Bus,number> & {muted:boolean}
const defaults:Settings={music:48,nature:42,effects:66,muted:false}
const storageKey='zeitschichten.audio.1'
function settings():Settings {
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey)??'null')
    if(saved && typeof saved.muted==='boolean' && ['music','nature','effects'].every(k=>
      Number.isFinite(saved[k]) && saved[k]>=0 && saved[k]<=100)) return saved
  } catch { /* Session-only settings if storage is unavailable. */ }
  return {...defaults}
}

// A generative, seasonal score. The scheduler uses the audio clock independently
// of simulation speed. Additional voices follow the actual settlement size.
const harmony=[
  [[50,57,62,66,69],[47,54,62,66,71],[43,55,59,62,69],[45,52,59,62,64]],
  [[43,55,59,62,67],[50,57,62,66,69],[45,57,61,64,71],[47,54,62,66,69]],
  [[47,54,59,62,66],[43,50,59,62,67],[45,52,57,64,69],[42,54,57,61,66]],
  [[40,52,59,62,66],[47,54,59,62,69],[43,50,57,62,67],[45,52,59,62,64]]
]
const hz=(m:number)=>440*2**((m-69)/12)

export class Soundscape {
  levels=settings()
  ctx?:AudioContext
  master!:GainNode
  channels!:Record<Bus,GainNode>
  noise!:AudioBuffer
  flow!:GainNode
  wind!:GainNode
  private next=0
  private step=0
  private chirp=0
  private crackle=0
  private paused=false
  private volume(node:GainNode,target:number) {
    if(this.ctx) node.gain.setTargetAtTime(target,this.ctx.currentTime,.04)
  }
  update(){
    try {localStorage.setItem(storageKey,JSON.stringify(this.levels))} catch {}
    if(!this.ctx) return
    this.volume(this.master,this.levels.muted?0:.78)
    for(const key of ['nature','music','effects'] as Bus[]) this.volume(this.channels[key],this.levels[key]/100)
  }
  enable(){
    if(!this.ctx) {
      if(!window.AudioContext) return false
      try {this.ctx=new window.AudioContext()} catch {return false}
      const c=this.ctx
      const gain=(dest:AudioNode,value=0)=>{
        const g=c.createGain();g.gain.value=value;g.connect(dest);return g
      }
      const compressor=c.createDynamicsCompressor()
      compressor.threshold.value=-14
      compressor.ratio.value=5
      compressor.connect(c.destination)
      this.master=gain(compressor)
      this.channels={music:gain(this.master),nature:gain(this.master),effects:gain(this.master)}
      const echo=c.createDelay()
      echo.delayTime.value=.36
      this.channels.music.connect(echo)
      echo.connect(gain(this.master,.16))
      this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
      const pcm=this.noise.getChannelData(0)
      for(let i=0;i<pcm.length;i++) pcm[i]=Math.random()*2-1
      const air=(freq:number,q:number)=>{
        const src=c.createBufferSource(),filter=c.createBiquadFilter()
        src.buffer=this.noise;src.loop=true
        filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=q
        src.connect(filter)
        const v=gain(this.channels.nature)
        filter.connect(v);src.start()
        return v
      }
      this.flow=air(1550,.64)
      this.wind=air(265,.92)
      this.update()
    }
    if(this.ctx.state==='suspended'&&!this.paused) void this.ctx.resume().catch(()=>{})
    return true
  }
  background(hidden:boolean) {
    this.paused=hidden
    if(!this.ctx) return
    if(hidden) void this.ctx.suspend().catch(()=>{})
    else this.enable()
  }
  private tone(bus:Bus,t:number,f:number,end:number,amp:number,attack:number,duration:number,type:OscillatorType='sine'){
    const c=this.ctx!,voice=c.createOscillator(),v=c.createGain()
    voice.type=type
    voice.frequency.setValueAtTime(f,t)
    voice.frequency.exponentialRampToValueAtTime(end,t+duration)
    v.gain.setValueAtTime(.00001,t)
    v.gain.exponentialRampToValueAtTime(amp,t+attack)
    v.gain.exponentialRampToValueAtTime(.00001,t+duration)
    voice.connect(v);v.connect(this.channels[bus]);voice.start(t);voice.stop(t+duration+.01)
  }
  private rustle(bus:Bus,t:number,hz:number,amp:number,duration:number){
    const c=this.ctx!,src=c.createBufferSource(),filter=c.createBiquadFilter(),v=c.createGain()
    src.buffer=this.noise
    filter.type='bandpass';filter.Q.value=.75;filter.frequency.value=hz
    v.gain.setValueAtTime(.00001,t);v.gain.linearRampToValueAtTime(amp,t+.005)
    v.gain.exponentialRampToValueAtTime(.00001,t+duration)
    src.connect(filter);filter.connect(v);v.connect(this.channels[bus])
    src.start(t,Math.random());src.stop(t+duration)
  }
  cue(name:Cue){
    if(!this.ctx || this.levels.muted || !this.levels.effects) return
    const t=this.ctx.currentTime+.006
    const hit=(offset:number,f:number,len:number,amp=.24)=>this.tone('effects',t+offset,f,f*.65,amp,.004,len)
    if(name==='select') hit(0,840,.085,.12)
    if(name==='error'){hit(0,190,.18);hit(.115,151,.21)}
    if(name==='build'||name==='upgrade'){
      hit(0,211,.21);hit(.12,307,.26)
      this.rustle('effects',t,1040,.28,.18)
      this.rustle('effects',t+.12,2300,.16,.28)
    }
    if(name==='road'||name==='remove'){
      this.rustle('effects',t,640,.42,.49)
      this.rustle('effects',t+.09,2050,.23,.55)
      hit(.05,name==='road'?122:84,.32)
    }
    const chime=name==='age'?[50,57,66,71,76]:name==='arrival'?[71,78]:name==='season'?[62,69,76]:name==='upgrade'?[69,74,78]:[]
    chime.forEach((m,i)=>this.tone('effects',t+.15*i,hz(m),hz(m),.116,.01,1.25))
  }
  play(s:State,riverDistance:number,fireDistance:number){
    if(!this.ctx || this.ctx.state!=='running'||this.levels.muted||this.paused) return
    const now=this.ctx.currentTime,sw=season(s)
    this.volume(this.flow,.027+.085*Math.exp(-riverDistance/230))
    this.volume(this.wind,(.063+.022*Math.sin(now*.5))*(sw===3?1.6:1))
    if(now>this.chirp && sw!==3) {
      this.chirp=now+5+Math.random()*11
      const pitch=2300+Math.random()*1250
      for(let j=0;j<3;j++) this.tone('nature',now+.14*j,pitch+j*106,pitch*(j===1?.79:1.28),.026,.018,.112)
    }
    if(now>this.crackle) {
      this.crackle=now+.14+Math.random()*.54
      this.rustle('nature',now,900+Math.random()*2650,.128*Math.exp(-fireDistance/200),.055+Math.random()*.11)
    }
    if(this.next<now) this.next=now+.05
    const n=s.buildings.filter(b=>!decoration(b.kind)).length
    while(this.next<now+.22){
      const t=this.next,i=this.step%12,bar=Math.floor(this.step/12)
      const chord=harmony[sw][(bar+Math.floor(bar/5))%4]
      const voice=(m:number,a:number,d:number,attack=.011,type:OscillatorType='sine')=>
        this.tone('music',t,hz(m),hz(m),a,attack,d,type)
      if(i===0) {
        voice(chord[0],.176,7.2,.65)
        voice(chord[1],.078,6.1,.8,'triangle')
      }
      if([0,4,7,10].includes(i) || (n>=4 && i===2)) {
        const k=1+((bar+i*3+Math.floor(Math.random()*2))%4)
        const m=chord[k]+(i===7?12:0)
        voice(m,.118,2.1,.009,'triangle');voice(m+12,.041,.86)
      }
      if(n>=5 && i%4===0) {
        this.tone('music',t,106,46,.11,.015,.48)
        this.rustle('music',t,460,.058,.31)
      }
      if(n>=6 && (i===3||i===8) && bar%3!==1) {
        const f=hz(chord[2+Math.floor(Math.random()*3)]+12)
        this.tone('music',t,f*.989,f,.069,.17,1.8)
        this.tone('music',t,f*1.999,f*2.001,.013,.21,1.4)
      }
      if(s.age===1 && [1,6,9].includes(i)) voice(chord[3]+12,.045,2.8,.015)
      this.step++
      this.next+=[.435,.38,.465,.52][sw]
    }
  }
}
