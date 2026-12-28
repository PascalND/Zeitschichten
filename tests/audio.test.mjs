import test from 'node:test'
import assert from 'node:assert/strict'
import {Soundscape} from '../src/audio.ts'
import {start,make} from '../src/sim.ts'

class Param {
  value=0
  setTargetAtTime(v){this.value=v}
  setValueAtTime(v){this.value=v}
  exponentialRampToValueAtTime(v){assert.ok(v>0);this.value=v}
  linearRampToValueAtTime(v){this.value=v}
}
class AudioMock {
  currentTime=1
  state='running'
  sampleRate=48000
  notes=[]
  createGain(){return {gain:new Param(),connect(){}}}
  createDynamicsCompressor(){return {threshold:new Param(),ratio:new Param(),connect(){}}}
  createDelay(){return {delayTime:new Param(),connect(){}}}
  createBuffer(){return {getChannelData:()=>new Float32Array(500)}}
  createBiquadFilter(){return {Q:new Param(),frequency:new Param(),connect(){}}}
  createBufferSource(){return {start(){},stop(){},connect(){}}}
  createOscillator(){
    const node={frequency:new Param(),start:t=>this.notes.push([node.frequency.value,t]),stop(){},connect(){}}
    return node
  }
  async suspend(){this.state='suspended'}
  async resume(){this.state='running'}
}

test('Mixer has no autoplay and manages volume, effects, mute and background',()=>{
  globalThis.window={AudioContext:AudioMock}
  const audio=new Soundscape()
  assert.equal(audio.ctx,undefined)
  audio.enable()
  audio.levels.music=27
  audio.update()
  assert.equal(audio.channels.music.gain.value,.27)
  for(const k of ['select','build','road','remove','error','upgrade','arrival','season','age'])audio.cue(k)
  const n=audio.ctx.notes.length
  assert.ok(n>12)
  audio.levels.muted=true
  audio.update()
  audio.play(start(),1,1);audio.cue('build')
  assert.equal(audio.ctx.notes.length,n)
  assert.equal(audio.master.gain.value,0)
  audio.background(true)
  assert.equal(audio.ctx.state,'suspended')
  audio.background(false)
  assert.equal(audio.ctx.state,'running')
})

test('Season shifts harmony and village size adds sound layers',()=>{
  globalThis.window={AudioContext:AudioMock}
  function notes(day,full){
    const s=start(),audio=new Soundscape()
    s.day=day
    if(full) for(let i=0;i<5;i++) s.buildings.push(make('hut',{x:120*i,y:350},0,3+i))
    audio.enable()
    audio.levels.muted=false
    audio.play(s,0,0)
    return audio.ctx.notes.filter(([f])=>f<1400)
  }
  const spring=notes(0,false),winter=notes(18,false),village=notes(0,true)
  assert.notEqual(spring[0][0],winter[0][0])
  assert.ok(village.length>spring.length)
})
