import type { Pen } from './art.ts'
import { oval, line, poly, stone, crown, pine, hearth, flame } from './art.ts'
import type { Structure, Tool } from './sim.ts'
import { buildings, decoration, make } from './sim.ts'
import { noise } from './map.ts'

export const depth=.67
type Vertex=[number,number,number]
type XY=[number,number]
export function model(c:Pen,b:Structure,age:number,season:number) {
  const rad=b.angle*Math.PI/180,cs=Math.cos(rad),sn=Math.sin(rad)
  const p=(x:number,y:number,z=0):XY=>[x*cs-y*sn,(x*sn+y*cs)*depth-z]
  const face=(color:string,...points:Vertex[])=>poly(c,color,...points.flatMap(q=>p(...q)))
  const beam=(color:string,w:number,a:Vertex,d:Vertex)=>line(c,color,w,...p(...a),...p(...d))
  const k=b.kind,def=buildings[k]
  c.lineCap='round'
  if(!decoration(k)) {
    oval(c,'#50391e2b',8,3,def.width*.64,def.depth*.41,.14)
    oval(c,'#c5985b85',0,0,def.width*.58,def.depth*.4)
  }
  if(k==='camp') {hearth(c);return}
  if(k==='pine') return pine(c,0,0,64,3,season)
  if(k==='stone') return stone(c,0,0,14,season===3)
  if(k==='flowers'){
    for(let i=0;i<30;i++){
      const [x,y]=p(noise(i,1)*24-12,noise(i,4)*17-8)
      line(c,'#497330',1.8,x,y,x+1,y-6)
      oval(c,['#ffd64b','#fff5d9','#d75837'][i%3],x+1,y-6,2.1,2.1)
    }
    return
  }
  if(k==='torch') {
    line(c,'#563721',4,0,0,0,-23)
    line(c,'#ecad57',1,-1,0,-1,-24)
    return
  }
  if(k==='hut'||k==='healer') {
    const h=age?22:3,peak=age?57:47,roof=k==='healer'?'#6a9780':age?'#e4b342':'#d18b49'
    const half=35,side=25,near=cs>=0?1:-1,end=sn>=0?1:-1
    // Draw the two visible walls, the gable, and both roof slopes, far side first.
    face('#a05832',[-half,side*near,0],[half,side*near,0],[half,side*near,h],[-half,side*near,h])
    const x=half*end
    face('#a86a3d',[x,-side,0],[x,side,0],[x,side,h],[x,0,peak],[x,-side,h])
    face('#4c291e',[x,-9,0],[x,9,0],[x,7,h+12],[x,0,peak-7],[x,-7,h+12])
    face('#281d1b',[x,-6,0],[x,6,0],[x,3,h+12],[x,0,peak-9])
    for(const sign of [-1,1]) {
      beam('#734423',3,[x,sign*side,0],[x,sign*side,h])
      beam('#fad596',2,[x,sign*10,1],[x,0,peak-5])
    }
    if(age) for(let j=-30;j<33;j+=12) beam('#663b27',2,[j,side*near,0],[j,side*near,h])
    for(const n of [-near,near]) {
      const y=n*29,light=n*sn>.02
      face(light?roof:k==='healer'?'#3f7563':'#93552c',[-39,0,peak],[39,0,peak],[39,y,h],[-39,y,h])
      for(let j=-37;j<=37;j+=age?3.5:15) {
        beam(age?'#ffe89a59':'#63391877',age?1.8:1.5,[j,0,peak],[j,y,h-1])
      }
      if(season===3) face('#f4f4e9cf',[-38,0,peak],[38,0,peak],[38,y*.72,h+10],[0,y*.84,h+6],[-38,y*.72,h+9])
      beam('#67391d',3.3,[x*1.1,0,peak+1],[x*1.1,y,h-1])
      beam('#f5cc7e',1.4,[x*1.1,0,peak+3],[x*1.1,y,h+1])
      beam('#563520',3,[-39,y,h],[39,y,h])
    }
    beam('#623c28',4,[-42,0,peak],[42,0,peak])
    beam('#ffd887',1.4,[-42,0,peak+2],[42,0,peak+2])
    if(k==='healer') {
      const [u,v]=p(20,0,peak)
      line(c,'#543627',2,u,v,u,v-21)
      poly(c,'#e6f4ce',u,v-20,u+19,v-17,u+16,v-5,u,v-8)
      oval(c,'#579475',u+8,v-13,5,2.6,-.6)
    }
  } else if(k==='food'||k==='fish') {
    for(const x of [-24,24]){
      for(const y of [-12,13]) beam('#734529',3.8,[x,y,0],[x,0,36])
      beam('#edbd72',1,[x,11,0],[x,0,35])
    }
    beam('#5e3520',4,[-30,0,32],[30,0,32])
    for(let i=-2;i<3;i++){
      const [x,y]=p(i*8,0,30)
      line(c,'#fff6b8',1,x,y,x,y+12)
      oval(c,k==='fish'?'#85bbca':'#c2572e',x,y+12,3,7,.35)
      if(k==='fish') poly(c,'#4e7582',x-3,y+15,x+1,y+22,x-6,y+21)
    }
    for (const a of [-14,3,19]) {
      const [x,y]=p(a,13)
      poly(c,'#a56729',x-10,y-10,x+10,y-10,x+7,y+3,x-8,y+3)
      oval(c,'#f3bf52',x,y-9,10,5)
      for(let j=0;j<9;j++) oval(c,k==='fish'?'#84c4c0':j%2?'#b43025':'#da5831',x-7+noise(j,a)*14,y-8-noise(j,8)*6,3,3)
    }
  } else if(k==='lumber') {
    for(let j=0;j<3;j++) for(let i=0;i<4-j;i++){
      const y=(i-(3-j)/2)*11,z=4+9*j
      beam('#683c1f',11,[-24,y,z],[24,y,z])
      beam('#bb6b37',6,[-24,y,z+2],[24,y,z+2])
      beam('#edaf6c',1,[-24,y,z+5],[24,y,z+5])
      const [ex,ey]=p(sn>0?24:-24,y,z)
      oval(c,'#fdd493',ex,ey,4,5)
      oval(c,'#bf8753',ex,ey,2,2.5)
    }
  } else if(k==='store') {
    oval(c,'#663922',0,-2,30,17)
    oval(c,'#b17f3b',0,-5,29,15)
    for(let i=-4;i<=4;i++) beam('#fad486',4,[i*5,-15,-1+7],[i*5,15,6])
    beam('#7c4922',3,[-24,0,8],[24,0,8])
  } else if(k==='craft'){
    stone(c,...p(-9,0),17)
    stone(c,...p(12,9),9)
    beam('#693727',5,[-10,9,8],[8,0,42])
    const [x,y]=p(8,0,42)
    poly(c,'#4a4946',x-10,y-4,x+5,y-8,x+18,y+9,x+5,y+13)
    poly(c,'#dfd7bf',x-10,y-4,x+5,y-8,x+11,y,x-5,y+4)
  } else if(k==='kiln') {
    oval(c,'#914026',0,-12,28,21)
    oval(c,'#c8683a',-3,-20,23,19)
    oval(c,'#f9b168',-1,-35,12,6)
    oval(c,'#612619',0,-35,9,4)
    oval(c,'#5a2919',...p(0,19,14),10,9)
    oval(c,'#ffb239',...p(0,19,12),6,5)
  } else if(k==='field'){
    face('#824728',[-55,-40,0],[55,-40,0],[55,40,0],[-55,40,0])
    for(let i=-6;i<=6;i++){
      beam('#b57442',5,[i*8,-37,0],[i*8,37,0])
      for(let j=-4;j<=4;j++){
        const [x,y]=p(i*8,j*8)
        line(c,season===3?'#ece7d0':'#afbd4c',2,x,y,x-1,y-(season===3?2:9))
        if(season===1||season===2) oval(c,'#ffdf67',x-2,y-12,2,4,-.23)
      }
    }
  } else if(k==='orchard'){
    const trees=[-31,0,31].flatMap(a=>[-19,19].map(y=>p(a,y))).sort((a,b)=>a[1]-b[1])
    for(const [x,y] of trees){
      crown(c,x,y,39,1,season)
      if(season===1||season===2) for(let j=0;j<6;j++) oval(c,'#ee4928',x+noise(j,12)*24-12,y-11-noise(j,4)*19,2,2)
    }
  }
  if(b.level===2) {
    const [x,y]=p(def.width*.45,def.depth*.42)
    line(c,'#583b24',2,x,y,x,y-37)
    poly(c,'#ffd770',x,y-36,x+15,y-33,x+11,y-28,x+15,y-24,x,y-25)
  }
}
export function icon(c:Pen,k:Tool,age:number) {
  c.translate(72,73)
  c.lineCap='round'
  if(k==='curve'||k==='road'){
    for(const [color,width] of [['#89552e',30],['#e3b46d',21]] as const) {
      c.beginPath()
      c.moveTo(-44,11)
      if(k==='curve') c.bezierCurveTo(58,8,-55,-49,39,-53)
      else c.lineTo(39,-45)
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    return
  }
  if(k==='remove'||k==='move') return
  const z=Math.min(1.47,121/buildings[k].width, k==='pine'?1.09:1.47)
  c.scale(z,z)
  model(c,make(k,{x:0,y:0},k==='hut'||k==='healer'?28:-18),age,1)
  if(k==='torch'){c.translate(0,-22);c.scale(.65,.65);flame(c,0)}
}
