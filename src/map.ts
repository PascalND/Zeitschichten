// World units are isotropic on the ground. Only the renderer compresses depth.
export type Point = { x:number, y:number }
export type Plot = Point & { angle:number, width:number, depth:number }
export const limits = {x:1460,y:1100}
export const inside = (p:Point) => Number.isFinite(p.x) && Number.isFinite(p.y) &&
  Math.abs(p.x)<=limits.x && Math.abs(p.y)<=limits.y
export const distance = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y)
export const river = (y:number) => 355 - 91*Math.cos((y-40)/207) + 52*Math.sin(y/129)
export const halfWidth = (y:number) => 58+10*Math.cos(y/83)+6*Math.sin(y/41)
export const bank = (p:Point) => Math.abs(p.x-river(p.y))-halfWidth(p.y)
export const water = (p:Point) => bank(p)<0
export const nearWater = (p:Point) => bank(p)<148
export function noise(i:number, salt=0) {
  let n=Math.imul(i+314159,1597334677)^Math.imul(salt+617,3812015801)
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}

export function local(p:Point & {angle:number},x:number,y:number):Point {
  const a=p.angle*Math.PI/180
  return {x:p.x+x*Math.cos(a)-y*Math.sin(a),y:p.y+x*Math.sin(a)+y*Math.cos(a)}
}
export function corners(p:Plot,margin=0) {
  const x=p.width/2+margin,y=p.depth/2+margin
  return [local(p,-x,-y),local(p,x,-y),local(p,x,y),local(p,-x,y)]
}
export function contains(p:Plot,q:Point,margin=0) {
  const offset=local({x:0,y:0,angle:-p.angle},q.x-p.x,q.y-p.y)
  return Math.abs(offset.x)<=p.width/2+margin && Math.abs(offset.y)<=p.depth/2+margin
}
// Separating axis test for two independently rotated footprints.
export function overlaps(a:Plot,b:Plot) {
  if(distance(a,b)>Math.hypot(a.width,a.depth)/2+Math.hypot(b.width,b.depth)/2+5) return false
  const ca=corners(a,1),cb=corners(b,1)
  for(const angle of [a.angle,a.angle+90,b.angle,b.angle+90]) {
    const n=angle*Math.PI/180
    const dot=(p:Point)=>Math.cos(n)*p.x+Math.sin(n)*p.y
    const x=ca.map(dot),y=cb.map(dot)
    if(Math.max(...x)<=Math.min(...y) || Math.max(...y)<=Math.min(...x)) return false
  }
  return true
}
export function interpolate(a:Point,b:Point,t:number) {
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}
}
export function sample(points:Point[],step=7) {
  const out:Point[]=[]
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(distance(a,b)/step))
    for(let j=0;j<n;j++) out.push(interpolate(a,b,j/n))
  }
  if(points.length) out.push(points[points.length-1])
  return out
}
export function onLand(p:Plot) {
  const ring=corners(p,2)
  return ring.every(inside) && sample([...ring,ring[0]],5).every(q=>bank(q)>1)
}
export function route(a:Point,b:Point,control?:Point) {
  if(!control) return sample([a,b])
  const n=Math.max(2,Math.ceil((distance(a,control)+distance(b,control))/6))
  return Array.from({length:n+1},(_,i)=>{
    const t=i/n
    return interpolate(interpolate(a,control,t),interpolate(control,b,t),t)
  })
}
export function segmentDistance(p:Point,a:Point,b:Point) {
  const dx=b.x-a.x,dy=b.y-a.y
  const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)
  return distance(p,interpolate(a,b,Math.max(0,Math.min(1,t))))
}
export function nearRoute(p:Point,points:Point[],radius:number) {
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    if(p.x<Math.min(a.x,b.x)-radius || p.x>Math.max(a.x,b.x)+radius ||
       p.y<Math.min(a.y,b.y)-radius || p.y>Math.max(a.y,b.y)+radius) continue
    if(segmentDistance(p,a,b)<=radius) return true
  }
  return false
}

// Continuous habitat functions place clusters of trees and outcrops.
export function forest(p:Point) {
  const {x,y}=p
  return Math.hypot(x+310,y+60)<158 || Math.hypot(x-545,y-63)<165 ||
    (Math.hypot(x,y)>265 && Math.sin(x/131+y/126)+Math.cos(y/93-x/174)+.6*Math.cos(x/61)>0)
}
export function rocks(p:Point) {
  return Math.hypot(p.x-100,p.y+238)<93 || Math.hypot(p.x+460,p.y-210)<104 ||
    (Math.hypot(p.x,p.y)>314 && Math.sin(p.x/137-p.y/171)+Math.cos(p.y/86)<-1.42)
}
export function describe(p:Point) {
  return water(p)?'Fluss':rocks(p)?'Felsgrund':forest(p)?'Wald':nearWater(p)?'Uferwiese':'Grasland'
}
