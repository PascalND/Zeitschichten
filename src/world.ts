import { noise, river, bank, forest, rocks, corners, contains, nearRoute, distance, water, halfWidth, local, interpolate } from './map.ts'
import type { Point } from './map.ts'
import { season, footprint, decoration } from './sim.ts'
import type { State, Structure } from './sim.ts'
import { oval, line, poly, stone, here, pine, crown, flame } from './art.ts'
import type { Pen } from './art.ts'
import { depth, model } from './models.ts'

export type Preview={focus:number,ghost?:Structure,road?:Point[],bad?:boolean,origin?:Point}
function ground(c:Pen,t:number) {
  const tones=['#9bb858','#b5b95e','#c79c54','#d4e4e6']
  c.fillStyle=tones[t]
  c.fillRect(-1600,-900,3200,1800)
  for(let i=0;i<4200;i++) {
    const x=noise(i,1)*3200-1600,y=noise(i,2)*1780-890,r=15+noise(i,3)*73
    const light=Math.sin(x/118+y/97) + Math.cos(y/67) + noise(i,4)
    poly(c,light>.55?'#ffffae14':'#285b4615',x-r,y,x-r*.17,y-r*.55,x+r,y-9,x+r*.23,y+r*.48)
  }
  for(let i=0;i<11500;i++) {
    const x=noise(i,9)*3200-1600,y=noise(i,10)*1800-900
    const tint=i%2?'#31472827':'#ffffc83b'
    if (i%3) oval(c,tint,x,y,1+noise(i,14)*4,.95)
    else poly(c,tint,x-4,y-5,x,y-1,x+2,y-6,x+2,y-1,x+6,y-4,x+2,y+1,x-1,y+1)
  }
  // Paint water against exactly the same bank equations used by the simulation.
  for(const [w,color] of [[19,'#51673560'],[12,'#b19b62'],[6,'#ebd69c'],[0,'#7ecbb1'],[-8,'#49afa5'],[-17,'#329ca0'],[-28,'#288991']] as const) {
    c.fillStyle=color
    c.beginPath()
    for(let y=-1300;y<=1300;y+=4) c.lineTo(river(y)-halfWidth(y)-w,y*depth)
    for(let y=1300;y>=-1300;y-=4) c.lineTo(river(y)+halfWidth(y)+w,y*depth)
    c.fill()
  }
  for(let i=0;i<1300;i++) {
    const y=noise(i,45)*2520-1260,x=river(y)+(noise(i,52)-.5)*(2*halfWidth(y)-14)
    line(c,i%3?'#d0fff356':'#13547838',.7+noise(i,61)*1.6,x,y*depth,x+noise(i,21)*13,y*depth-1)
  }
  for(let i=0;i<400;i++) {
    const y=noise(i,59)*2520-1260,x=river(y)+(halfWidth(y)-4+noise(i,13)*22)*(i%2?1:-1)
    if(i%3===0) stone(c,x,y*depth,2+noise(i,97)*8,t===3)
    else for(let j=0;j<7;j++) line(c,j%2?'#607831':'#9aab40',2,x,y*depth,x+noise(i,j)*14-7,y*depth-3-noise(i+j,5)*11)
  }
}
function path(c:Pen,points:Point[],tint?:string) {
  if(points.length<2) return
  c.save()
  c.scale(1,depth)
  c.lineCap=c.lineJoin='round'
  c.beginPath()
  points.forEach(q=>c.lineTo(q.x,q.y))
  for(const [color,w] of [['#593c2477',24],['#bc8f55',20],[tint||'#e4bd7e',15]] as const) {
    c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  if(!tint) points.forEach((v,i)=>{
    const a=points[i-1]
    if(!a) return
    if(bank(v)<7) {
      const angle=Math.atan2(v.y-a.y,v.x-a.x)
      here(c,v.x,v.y,1,()=>{
        c.rotate(angle)
        const len=distance(a,v)
        c.fillStyle='#653e24';c.fillRect(-len-1,-15,len+1,30)
        c.fillStyle=i%2?'#b9824b':'#d19759';c.fillRect(-len,-14,len-.3,28)
        if(i%3===1) for(const side of [-13,13]) oval(c,'#f5c381',0,side,2.4,2.4)
      })
    } else oval(c,'#a0733842',v.x+noise(i,5)*11-5,v.y+noise(i,7)*11-5,1.1,1.6)
  })
  c.restore()
}

type Item=Point & {seed:number,kind:'tree'|'rock'|'shrub'|'bloom',height:number}
const landscape:Item[]=[]
for(let i=0;i<5600;i++){
  const p={x:noise(i,13)*3140-1570,y:noise(i,29)*2450-1225}
  if(bank(p)<18 || Math.hypot(p.x,p.y)<128) continue
  const w=forest(p),r=rocks(p)
  if(!w&&!r && i%5!==1) continue
  const kind=r?'rock':w?(i%4?'tree':'shrub'):i%3?'bloom':'shrub'
  landscape.push({...p,seed:i,kind,height:noise(i,66)})
}
landscape.sort((a,b)=>a.y-b.y)
function plant(c:Pen,o:Item,t:number) {
  const x=o.x,y=o.y*depth,i=o.seed
  const h=o.height
  if(o.kind==='tree') {
    if(noise(i,35)>.36) pine(c,x,y,42+h*62,i,t)
    else crown(c,x,y,34+h*43,i,t)
  } else if(o.kind==='rock'){
    stone(c,x,y,6+Math.pow(h,2)*32,t===3)
  } else if(o.kind==='shrub'){
    crown(c,x,y,10+11*h,i,t)
    if(t<3&&i%3===1) for(let j=0;j<6;j++) oval(c,'#dd4731',x+noise(i,j)*12-6,y-4-noise(i,j+1)*7,1.7,1.6)
  } else if(t!==3) for(let j=0;j<9;j++){
    const u=x+noise(i,j)*22-11,v=y+noise(i+2,j)*13-6
    line(c,'#759041',1.2,u,v,u-1,v-4)
    oval(c,['#fffbd8','#ffce47','#c294d4'][i%3],u-1,v-5,1.65,1.5)
  }
}

function terrainLayer(s:State,scale:number) {
  const canvas=document.createElement('canvas')
  canvas.width=3200*scale
  canvas.height=1800*scale
  const p=canvas.getContext('2d')!
  p.scale(scale,scale)
  p.translate(1600,900)
  const t=season(s)
  ground(p,t)
  for(const r of s.roads) path(p,r.points)
  const footprints=s.buildings.map(footprint)
  const objs:(Item|Structure)[]=landscape.filter(o=>
    !footprints.some(b=>Math.abs(b.x-o.x)<112&&Math.abs(b.y-o.y)<130&&
      (contains(b,o,16)||contains(b,{x:o.x,y:o.y-34},14))) &&
    !s.roads.some(r=>nearRoute(o,r.points,20)))
  objs.push(...s.buildings)
  objs.sort((a,b)=>a.y-b.y)
  for(const o of objs) {
    if('seed' in o) plant(p,o,t)
    else here(p,o.x,o.y*depth,1,()=>model(p,o,s.age,t))
  }
  return canvas
}

function person(c:Pen,x:number,y:number,a:number,n:number) {
  const step=Math.sin(a)*2.5
  here(c,x,y,.92,()=>{
    oval(c,'#3f29175e',3,1,7,2.4)
    for(const j of [-1,1]) line(c,'#40291e',2.8,j*2,-6,j*step,0)
    poly(c,'#4e3224',-6,-4,-4,-15,3,-15,6,-5,2,-3)
    poly(c,['#c96736','#f6bd65','#448788'][n%3],-5,-6,-4,-14,2,-15,4,-7)
    line(c,'#9b5b39',2.4,-3,-12,-4-step,-7)
    oval(c,'#ba7141',0,-16,4.2,4.9)
    oval(c,'#483022',-.5,-19,4.7,3)
    oval(c,'#483022',-3,-16,1.6,3)
  })
}

function deer(c:Pen,x:number,y:number,t:number,d:number) {
  here(c,x,y,.94,()=>{
    c.scale(d,1)
    oval(c,'#2933203f',0,0,20,5)
    for(const a of [-1,1]) for(const b of [-1,1])
      line(c,b===1?'#8f592e':'#654021',2,9*a,-12,10*a+b*2,-6,a*11+b*3+Math.sin(t*4)*b*3,0)
    oval(c,'#a45d2a',0,-14,14,7)
    oval(c,'#f0cf95',-11,-13,3,4)
    line(c,'#b66d36',7,9,-14,13,-24)
    oval(c,'#b96b33',15,-25,6,3,.29)
    line(c,'#684020',1.3,14,-26,9,-34,11,-38)
    line(c,'#684020',1.3,11,-31,6,-34,6,-37)
    oval(c,'#271a16',17,-26,1,1)
  })
}
function plotOutline(c:Pen,b:Structure,color:string){
  const pts=corners(footprint(b),3)
  c.beginPath()
  for(const v of pts) c.lineTo(v.x,v.y*depth)
  c.closePath()
  c.fillStyle=color+'42';c.fill()
  c.strokeStyle=color;c.lineWidth=2;c.stroke()
  const a=local(b,0,buildWidth(b)+6),v=local(b,-6,buildWidth(b)),u=local(b,6,buildWidth(b))
  poly(c,color,a.x,a.y*depth,v.x,v.y*depth,u.x,u.y*depth)
}
function buildWidth(b:Structure){return footprint(b).depth/2+5}

export function viewport(canvas:HTMLCanvasElement) {
  const c=canvas.getContext('2d')!
  let w=0,h=0,ratio=1,scale=1,dx=0,dy=0,world:HTMLCanvasElement,previous=''
  let ox=0,oy=0
  function move(x:number,y:number){
    const limitX=Math.max(0,1570*scale-w/2),limitY=Math.max(0,855*scale-h/2)
    dx=Math.max(-limitX,Math.min(limitX,dx+x))
    dy=Math.max(-limitY,Math.min(limitY,dy+y))
    ox=w*.5+dx
    oy=h*.5+dy
  }
  function zoom(k:number,x=w/2,y=h/2) {
    const last=scale
    scale=Math.max(w/3110,h/1680,.48,Math.min(3.2,k*scale))
    move((ox-x)*(scale/last-1),(oy-y)*(scale/last-1))
  }
  function reset(){
    dx=dy=0
    scale=Math.min(1.7,w/935,h/595)
    move(0,0);zoom(1)
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    ratio=Math.min(2,window.devicePixelRatio || 1)
    canvas.width=w*ratio;canvas.height=h*ratio
    reset()
  }
  resize()
  window.addEventListener('resize',resize)
  const pick=(x:number,y:number):Point=>({x:(x-ox)/scale,y:(y-oy)/(depth*scale)})
  function draw(s:State,pre:Preview,time:number) {
    const id=season(s)+'/'+s.age+'/'+s.buildings.map(b=>[b.id,b.kind,b.x,b.y,b.angle,b.level].join(',')).join('|')+'/'+s.roads.map(r=>r.id).join(',')
    if(id!==previous){world=terrainLayer(s,1.4);previous=id}
    c.setTransform(ratio,0,0,ratio,0,0)
    c.fillStyle='#445738';c.fillRect(0,0,w,h)
    c.save()
    c.translate(ox,oy)
    c.scale(scale,scale)
    c.drawImage(world,-1600,-900,3200,1800)
    for(let j=0;j<85;j++) {
      const y=((time*17+noise(j,40)*2400)%2400)-1200
      const x=river(y)+noise(j,12)*63-32
      if(!s.roads.some(r=>nearRoute({x,y},r.points,18))) line(c,'#efffea9e',1,x,y*depth,x+8,y*depth-1,x+15,y*depth)
    }
    for(let i=0;i<5;i++){
      const x=-166+i*36+Math.sin(time*.12+i)*36,y=197+Math.sin(time*.19+i*2)*22
      if(!s.buildings.some(b=>distance(b,{x,y})<60)) deer(c,x,y*depth,time+i,Math.cos(time*.12+i)>0?1:-1)
    }
    const places=s.buildings.filter(b=>!decoration(b.kind))
    const home=places.find(b=>b.kind==='camp')!
    for(let i=0;i<Math.min(s.people,28);i++){
      const a=time*.3+i*2.39
      let x=home.x+Math.cos(a)*(42+i*2),y=home.y+Math.sin(a)*(41+i*2)
      if(s.roads.length && i%2===1){
        const road=s.roads[Math.floor(i/2)%s.roads.length].points
        const part=(.5+.49999*Math.sin(a*.52))*(road.length-1)
        const q=interpolate(road[Math.floor(part)],road[Math.ceil(part)],part%1)
        x=q.x;y=q.y
      } else if(places.length>1) {
        const b=places[1+i%(places.length-1)]
        x+=(b.x-home.x)*(.5+.5*Math.sin(a))
        y+=(b.y-home.y)*(.5+.5*Math.sin(a))
        if(water({x,y})||places.some(p=>contains(footprint(p),{x,y},-4))) continue
      }
      person(c,x,y*depth,time*6+i,i)
    }
    const dusk=.5+.5*Math.sin(time*.078-1.6)
    c.fillStyle='rgba(37,34,72,'+(.23*dusk)+')'
    c.fillRect(-1600,-900,3200,1800)
    for(const b of s.buildings) {
      const y=b.y*depth
      if(b.kind==='camp'||b.kind==='torch') {
        const hot=b.kind==='camp'
        const light=c.createRadialGradient(b.x,y,0,b.x,y,hot?95:58)
        light.addColorStop(0,'rgba(255,172,49,'+(.25+dusk*.6)+')')
        light.addColorStop(1,'#ffb23900')
        c.fillStyle=light;c.fillRect(b.x-96,y-96,192,192)
        here(c,b.x,y-(hot?0:22),hot?1:.4,()=>flame(c,time))
      }
      if(b.paused) {
        oval(c,'#182725ed',b.x,y-28,10,10)
        for(const v of [-2,2])line(c,'#ffda8b',2,b.x+v,y-32,b.x+v,y-24)
      }
      if(b.id===pre.focus) plotOutline(c,b,'#fff2b0')
    }
    for(const r of s.roads) if(r.id===pre.focus) path(c,r.points,'#ffeb99')
    if(pre.road) path(c,pre.road,pre.bad?'#f68d76':'#ffe392')
    if(pre.origin) oval(c,'#fff4b1',pre.origin.x,pre.origin.y*depth,6,4)
    if(pre.ghost) {
      const b=pre.ghost
      plotOutline(c,b,pre.bad?'#ff785f':'#e7ffab')
      c.globalAlpha=pre.bad?.5:.83
      here(c,b.x,b.y*depth,1,()=>model(c,b,s.age,season(s)))
    }
    c.restore()
    if(season(s)===3) for(let i=0;i<126;i++)
      oval(c,'#ffffffaa',(noise(i,91)*w+time*8)%w,(noise(i,92)*h+time*(11+i%15))%h,1.25,1.3)
    for(let i=0;i<5;i++){
      const x=(time*21+i*18)%(w+200)-95,y=h*.23+Math.sin(time*.32)*15+Math.abs(i-2)*9
      const flap=Math.sin(i+time*4)*3
      line(c,'#273b36bb',1.5,x-6,y+flap,x,y+2,x+6,y+flap)
    }
    const shade=c.createRadialGradient(w*.5,h*.45,Math.min(w,h)*.24,w*.5,h*.5,Math.max(w,h)*.66)
    shade.addColorStop(0,'#1f271400')
    shade.addColorStop(1,'#0d282775')
    c.fillStyle=shade;c.fillRect(0,0,w,h)
  }
  return {draw,move,zoom,reset,pick,center:()=>pick(w/2,h/2),invalidate:()=>{previous=''}}
}
