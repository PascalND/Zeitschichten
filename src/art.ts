import { noise } from './map.ts'
import type { Kind } from './sim.ts'

export type Pen = CanvasRenderingContext2D
export function poly(c:Pen, color:string, ...p:number[]) {
  c.fillStyle=color
  c.beginPath()
  c.moveTo(p[0],p[1])
  for (let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1])
  c.closePath()
  c.fill()
}
export function line(c:Pen, color:string, w:number, ...p:number[]) {
  c.beginPath()
  c.strokeStyle=color
  c.lineWidth=w
  c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2) c.lineTo(p[i],p[i+1])
  c.stroke()
}
export function oval(c:Pen,color:string,x:number,y:number,rx:number,ry:number,angle=0) {
  c.fillStyle=color
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,Math.PI*2)
  c.fill()
}
export function here(c:Pen,x:number,y:number,z:number,draw:()=>void) {
  c.save()
  c.translate(x,y)
  c.scale(z,z)
  draw()
  c.restore()
}
export function stone(c:Pen,x:number,y:number,r:number,snow=false) {
  here(c,x,y,r,()=>{
    oval(c,'#222e3640',.18,0,1.3,.52)
    poly(c,'#535857',-1,0,-.78,-.77,.16,-1.2,.9,-.6,1,.1,.4,.34,-.6,.24)
    poly(c,'#858374',-1,0,-.78,-.77,-.12,-.4,-.23,.26,-.6,.24)
    poly(c,snow?'#fcfff5':'#c3b9a2',-.78,-.77,-.34,-1.22,.16,-1.2,.58,-.92,.17,-.55,-.12,-.4)
    poly(c,'#666966',-.12,-.4,.17,-.55,.58,-.92,.7,-.02,.4,.34,-.23,.26)
  })
}
export function pine(c:Pen,x:number,y:number,h:number,n:number,t:number) {
  const tones = [
    ['#214e3f','#307052','#568550','#8da748'],
    ['#1e453b','#2d6954','#408564','#7c9e56'],
    ['#1f463e','#275d4a','#3e7354','#699557'],
    ['#264b42','#416e54','#739746','#acb74e']
  ][n % 4]
  here(c,x,y,h/80,()=>{
    oval(c,'#223b3647',17,3,33,10,.21)
    oval(c,'#17333247',3,0,18,8)
    poly(c,'#583e2c',-4,0,-2,-41,2,-45,4,0,1,2)
    line(c,'#bc885b',1.8,-2,0,-2,-19)
    for (let j=0;j<3;j++) {
      const r=24-j*4, b=-9-j*16, top=b-39
      poly(c,tones[0],-r,b,-r*.72,b-10,-r*.9,b-9,1,top,r*.92,b-9,r*.67,b-11,r,b,r*.44,b-2,r*.57,b+1,0,b+6,-r*.7,b+2,-r*.48,b-1)
      poly(c,t===3?'#acccce':tones[1],0,top,r*.8,b-8,r*.45,b-10,r,b,r*.2,b-5,0,b+4,-r*.65,b-2)
      poly(c,t===3?'#d7e7e2':tones[2],0,top,-r,b,-r*.25,b-5,0,b+2,r*.14,b-8)
      poly(c,t===3?'#fffbef':tones[3],0,top,-r*.88,b-8,-r*.39,b-11,-r*.56,b-5,-r*.12,b-13)
    }
  })
}
export function crown(c:Pen,x:number,y:number,h:number,n:number,t:number) {
  const tones = t===2?['#853e23','#b5552b','#dd8438','#faba51']:t===3?
    ['#5b756d','#85a49a','#becfc2','#faf8ec']:n%2?
    ['#476238','#748f37','#94ac41','#ced35b']:['#365e3e','#538238','#74a040','#acc447']
  here(c,x,y,h/60,()=>{
    oval(c,'#28382d50',13,3,36,12,.19)
    poly(c,'#685039',-5,0,-2,-21,-15,-40,-10,-42,0,-29,9,-45,14,-42,3,-23,5,0)
    for(const [a,b,r] of [[-13,-28,17],[12,-30,18],[0,-44,19]]) {
      poly(c,tones[0],a-r,b,a-.8*r,b-.7*r,a+.69*r,b-.82*r,a+r,b+.1*r,a+.65*r,b+.75*r,a-.15*r,b+r,a-.8*r,b+.58*r)
      poly(c,tones[1],a-r,b,a-r*.4,b-r,a+.69*r,b-.82*r,a+r,b+.1*r,a+.25*r,b+.64*r,a-.5*r,b+.58*r)
      poly(c,tones[2],a-r,b,a-r*.4,b-r,a+.3*r,b-r*.9,a+r*.3,b,a-.6*r,b+.35*r)
      poly(c,tones[3],a-r,b,a-r*.4,b-r,a+.3*r,b-r*.9,a-.25*r,b-.23*r)
    }
  })
}
export function log(c:Pen,x:number,y:number,z=1) {
  here(c,x,y,z,()=>{
    line(c,'#563323',9,-17,4,19,-6)
    line(c,'#ab6636',5,-17,2,19,-8)
    line(c,'#edac59',1,-17,0,17,-10)
    oval(c,'#ffcb7a',-17,3,4,4.7)
    oval(c,'#aa6639',-17,3,2.2,2.9)
  })
}

function tent(c:Pen, village:boolean) {
  oval(c,'#40291655',6,1,49,16)
  if (village) {
    poly(c,'#b36533',-36,-26,10,-10,10,9,-36,0)
    poly(c,'#e1b870',10,-10,35,-24,35,0,10,9)
    poly(c,'#533626',16,-9,25,-14,25,4,16,7)
    poly(c,'#83512f',-44,-23,-17,-52,21,-40,42,-20,11,-7)
    poly(c,'#ffcb66',-44,-23,-17,-52,21,-40,11,-7)
    for(let i=0;i<11;i++) line(c,'#d79843',2,-17+i*3.6,-51+i*1.1,-43+i*5,-24+i*1.45)
    return
  }
  poly(c,'#86442a',-39,0,-18,-49,7,-54,36,-4,33,4,13,10,-12,9)
  poly(c,'#b26538',-18,-49,7,-54,36,-4,10,9,-6,-12)
  poly(c,'#efaf62',-39,0,-18,-49,7,-54,-7,9,-22,6)
  poly(c,'#ffd88a',-39,0,-18,-49,-10,-51,-25,0)
  poly(c,'#ce8347',7,-54,26,-32,37,-1,22,-9)
  poly(c,'#49281e',-6,9,5,-38,18,9)
  poly(c,'#211d1a',0,8,5,-29,13,8)
  for(const [x,y,a,b] of [[-42,2,-14,-56],[-24,9,-9,-18],[-10,12,10,-63],[21,12,3,-64],[39,1,14,-48]]) {
    line(c,'#583722',3,x,y,a,b)
    line(c,'#ffd088',.9,x-1,y,a-1,b)
  }
  line(c,'#784928',1.3,-32,-14,-19,-9,-4,-10)
  line(c,'#ebc184',1.5,-1,-40,10,-42)
}

export function structure(c:Pen,k:Kind,village=false) {
  c.lineCap='round'
  oval(c,'#62402647',4,4,39,14)
  if(k==='hut') return tent(c,village)
  if(k==='camp') {
    oval(c,'#966238',0,0,24,13)
    oval(c,'#473531',0,-2,20,10)
    for(let a=0;a<6.2;a+=.53) stone(c,Math.cos(a)*22,Math.sin(a)*11,4.8)
    log(c,0,1,.76)
    here(c,0,1,.8,()=>{c.rotate(.65); log(c,0,0)})
    for(const [x,y,z] of [[-31,-12,.57],[29,14,.62],[-30,17,.42]]) log(c,x,y,z)
  } else if(k==='lumber') {
    for(let i=0;i<6;i++) log(c,i%3*9-10,7-Math.floor(i/3)*9+i%3*2)
    log(c,1,-9)
    line(c,'#71401d',5,9,-8,24,-41)
    poly(c,'#43372b',15,-39,36,-36,30,-21,14,-32)
    poly(c,'#b4b1a6',25,-36,37,-36,30,-21,22,-28)
  } else if (k==='food') {
    for(const x of [-23,21]){
      line(c,'#523826',4,x,1,x,-39)
      line(c,'#965c2d',3,x-9,7,x+2,-37)
    }
    line(c,'#492c21',4,-30,-34,29,-34)
    for(let i=-2;i<3;i++){
      line(c,'#ffe7ae',1.2,i*8,-33,i*8,-18)
      oval(c,'#ba4a2d',i*8,-22+i%2*4,3.8,7,.2)
    }
    for (const x of [-16,7,23]) {
      poly(c,'#a56729',x-11,-8,x+11,-8,x+7,5,x-8,5)
      oval(c,'#f3bf52',x,-8,11,5)
      for(let j=0;j<9;j++) oval(c,j%2?'#b43025':'#da5831',x-7+noise(j,x)*14,-8-noise(j,8)*6,3,3)
    }
  } else if(k==='store') {
    oval(c,'#563e24',0,-2,32,14)
    oval(c,'#ba7c37',0,-5,30,13)
    for (let i=-3;i<=3;i++) line(c,'#fac970',4,i*6-7,-11,i*6+6,3)
    line(c,'#784126',3,-28,-1,26,-9)
    log(c,7,-12,.7)
  } else if(k==='craft') {
    stone(c,0,0,19)
    stone(c,20,4,10)
    stone(c,-22,6,6)
    line(c,'#5b3524',6,-14,-15,14,-46)
    poly(c,'#49464a',4,-49,17,-51,32,-35,19,-31)
    poly(c,'#c7c3af',4,-49,17,-51,22,-45,10,-43)
    line(c,'#f8cb8f',3,6,-45,21,-34)
  } else if(k==='path') {
    line(c,'#784c31',6,0,5,0,-41)
    poly(c,'#efb45e',-19,-34,14,-40,25,-34,14,-25,-19,-19)
    poly(c,'#a06032',-19,-19,14,-25,25,-34,17,-21,-19,-14)
  } else {
    poly(c,'#824628',-45,0,0,-23,46,0,0,21)
    for(let j=0;j<5;j++)for(let i=0;i<6;i++){
      const x=-35+i*8+j*8, y=-i*3+j*4
      line(c,'#ebbd42',2,x,y,x-2,y-14)
      oval(c,'#ffe674',x-2,y-14,2,5,-.35)
    }
  }
}

export function flame(c:Pen,time:number) {
  const g=c.createRadialGradient(0,-8,0,0,-8,48)
  g.addColorStop(0,'#ffbe3a99'); g.addColorStop(1,'#ffb43600')
  c.fillStyle=g
  c.fillRect(-48,-56,96,96)
  const f=Math.sin(time*8)*3
  poly(c,'#fc5320',-13,-6,-14,-26,-6,-19,-1+f,-42,7,-23,13,-29,12,-9,4,0,-7,-1)
  poly(c,'#ffb522',-9,-3,-9,-22,-4,-16,1-f,-32,6,-13,10,-15,7,-2)
  poly(c,'#fff8a0',-6,-3,1+f,-20,5,-2,1,1)
  for(let i=0;i<6;i++) {
    const t=(time*.45+i/6)%1
    c.globalAlpha=.42*(1-t)
    oval(c,'#f5f2d9',t*22+Math.sin(7*t+time)*4,-29-t*60,4+t*8,5+t*6)
    c.globalAlpha=1
  }
}
