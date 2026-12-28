import { noise } from './map.ts'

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

export function hearth(c:Pen) {
  c.lineCap='round'
  oval(c,'#966238',0,0,24,13)
  oval(c,'#473531',0,-2,20,10)
  for(let a=0;a<6.2;a+=.53) stone(c,Math.cos(a)*22,Math.sin(a)*11,4.8)
  log(c,0,1,.76)
  here(c,0,1,.8,()=>{c.rotate(.65); log(c,0,0)})
  for(const [x,y,z] of [[-31,-12,.57],[29,14,.62],[-30,17,.42]]) log(c,x,y,z)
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
