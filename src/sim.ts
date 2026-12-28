import { nearWater, forest, rocks, inside, distance, nearRoute, onLand, overlaps, water, sample } from './map.ts'
import type { Point, Plot } from './map.ts'

export const seasons = ['Frühling','Sommer','Herbst','Winter']
export const chapters = ['Altsteinzeit','Jungsteinzeit']
export const days=6, year=days*4
export const season=(s:State)=>Math.floor(s.day/days)%4
const site=(name:string,cost:number,jobs:number,width:number,depth:number,help:string,age=0)=>
  ({name,cost,jobs,width,depth,help,age})

export const buildings={
  camp:site('Feuerstelle',0,0,65,56,'Treffpunkt der Gemeinschaft.'),
  hut:site('Unterstand',6,0,78,56,'Vier Schlafplätze. Mit Ausbau sind es sechs.'),
  store:site('Vorratsgrube',4,0,62,54,'Platz für 36 weitere Rationen.'),
  healer:site('Kräuterhütte',8,1,75,60,'Verkürzt die Wartezeit für Zuzug um einen Tag.'),
  food:site('Sammelplatz',4,2,68,49,'Im Wald und am Ufer gibt es täglich eine Ration mehr.'),
  fish:site('Fischfang',5,1,58,50,'Am Ufer ganzjährig Fisch fangen. Weniger Ertrag im Winter.'),
  lumber:site('Holzplatz',3,1,68,52,'Liefert im Wald täglich 4 Holz, sonst 2.'),
  craft:site('Werkplatz',5,1,62,47,'Auf Fels täglich 2 Erfahrung, sonst 1.'),
  field:site('Acker',6,2,112,81,'Ernte im Sommer und Herbst. Am Fluss fällt sie größer aus.',1),
  orchard:site('Obstgarten',8,1,100,82,'Trägt im Sommer und Herbst Früchte.',1),
  kiln:site('Töpferofen',10,1,68,60,'Verarbeitet täglich 1 Holz zu 2 Erfahrung. Krüge erhöhen den Lagerraum um 24.',1),
  pine:site('Tanne',1,0,24,24,'Pflanze einen einzelnen Baum.'),
  flowers:site('Blumen',0,0,24,17,'Bunte Wildblumen für dein Lager.'),
  stone:site('Findling',0,0,30,22,'Gestalte einen Steingarten.'),
  torch:site('Fackel',1,0,15,15,'Beleuchtet Wege in der Dämmerung.')
}
export type Kind=keyof typeof buildings
export type Tool=Kind|'road'|'curve'|'remove'|'move'
export type Structure=Point & {kind:Kind,angle:number,level:1|2,id:number,paused:boolean}
export type Road={id:number,points:Point[],cost:number}
export type State={
  version:2,day:number,age:0|1,people:number,food:number,wood:number,skill:number,
  safe:number,winters:number,settled:boolean,next:number,buildings:Structure[],roads:Road[],creative?:boolean
}

export const decoration=(k:Kind)=>['pine','flowers','stone','torch'].includes(k)
export function make(kind:Kind,p:Point,angle=0,id=0):Structure {
  // Normalize negative zero so a JSON round trip preserves exact coordinates.
  return {x:p.x+0,y:p.y+0,kind,angle:((angle%360)+360)%360,level:1,id,paused:false}
}
export function start(creative=false):State {
  if(creative) return {version:2,creative:true,day:0,age:1,people:2,food:0,wood:0,skill:10,safe:0,
    winters:0,settled:false,next:2,buildings:[make('camp',{x:0,y:0},0,1)],roads:[]}
  return {version:2,day:0,age:0,people:6,food:22,wood:24,skill:0,safe:0,winters:0,settled:false,next:3,
    buildings:[make('camp',{x:0,y:0},0,1),make('hut',{x:-81,y:-76},22,2)],roads:[]}
}
export const footprint=(b:Structure):Plot=>({...b,width:buildings[b.kind].width,depth:buildings[b.kind].depth})
export const count=(s:State,k:Kind)=>s.buildings.filter(b=>b.kind===k).length
export const beds=(s:State)=>2+s.buildings.reduce((n,b)=>n+(b.kind==='hut'?2+2*b.level:0),0)
export const capacity=(s:State)=>36+s.buildings.reduce((n,b)=>n+(b.kind==='store'?36*b.level:b.kind==='kiln'?24:0),0)
export const free=(s:State)=>s.people-s.buildings.reduce((n,b)=>n+(b.paused?0:buildings[b.kind].jobs),0)
export const roadAccess=(s:State,b:Structure)=>s.roads.some(r=>nearRoute(b,r.points,Math.max(buildings[b.kind].depth,buildings[b.kind].width)/2+26))

export function reason(s:State,b:Structure,moving?:number):string {
  const def=buildings[b.kind]
  if(!def || def.age>s.age || (b.kind==='camp' && !(s.creative && moving!==undefined))) return 'Noch nicht verfügbar.'
  if(!inside(b)||!Number.isFinite(b.angle)) return 'Außerhalb der Karte.'
  if(!onLand(footprint(b))) return 'Die Grundfläche braucht festen Boden innerhalb der Karte.'
  if(b.kind==='fish' && !nearWater(b)) return 'Rücke näher ans Flussufer.'
  if(s.buildings.some(a=>a.id!==moving && overlaps(footprint(a),footprint(b)))) return 'Die Gebäude überlappen sich.'
  if(moving===undefined) {
    if(s.buildings.length>=600) return 'Die Karte hat ihr Baulimit erreicht.'
    if(!s.creative && free(s)<def.jobs) return 'Zu wenig freie Hände. Pausiere eine Arbeitsstätte oder schaffe Wohnraum.'
    if(!s.creative && s.wood<def.cost) return 'Es fehlen '+(def.cost-s.wood)+' Holz.'
  }
  return ''
}
export function build(s:State,kind:Kind,p:Point,angle=0):string {
  const b=make(kind,p,angle,s.next),error=reason(s,b)
  if(error) return error
  if(!s.creative) s.wood-=buildings[kind].cost
  s.buildings.push(b)
  if(s.creative) s.people=beds(s)
  s.next++
  return ''
}
export function moveBuilding(s:State,id:number,p:Point,angle:number) {
  const b=s.buildings.find(o=>o.id===id)
  if(!b) return 'Bauwerk fehlt.'
  const target={...b,x:p.x+0,y:p.y+0,angle:make(b.kind,p,angle).angle}
  const error=reason(s,target,id)
  if(!error) Object.assign(b,target)
  return error
}
export function roadPlan(s:State,points:Point[]) {
  const length=points.reduce((d,p,i)=>i?d+distance(p,points[i-1]):0,0)
  const bridge=points.some(water)
  const cost=s.creative?0:Math.ceil(length/155)+(bridge?4:0)
  const error=points.length<2 || length<18?'Der Weg ist zu kurz.':
    points.length>1500 || !points.every(inside)?'Außerhalb der Karte.':
    water(points[0])||water(points[points.length-1])?'Beide Enden müssen auf Land liegen.':
    length>1800?'Teile diesen Weg in kürzere Abschnitte.':
    s.roads.length>=180?'Das Wegenetz hat sein Limit erreicht.':
    cost>s.wood?'Es fehlen '+(cost-s.wood)+' Holz.':''
  return {cost,bridge,length,error}
}
export function addRoad(s:State,path:Point[]) {
  if(path.length>1500 || !path.every(inside)) return 'Ungültiger Verlauf.'
  const points=path.every((p,i)=>!i||distance(path[i-1],p)<=7.001)?path.map(p=>({...p})):sample(path,7)
  const {cost,error}=roadPlan(s,points)
  if(error) return error
  s.wood-=cost
  s.roads.push({id:s.next++,points,cost})
  return ''
}
export function dismantle(s:State,id:number) {
  const b=s.buildings.find(o=>o.id===id),road=s.roads.find(o=>o.id===id)
  if(!b && !road) return 'Wähle ein Bauwerk oder einen Weg.'
  if(b?.kind==='camp') return 'Die Feuerstelle bleibt bestehen.'
  const rest={...s,buildings:s.buildings.filter(v=>v.id!==id)}
  if(!s.creative && beds(rest)<s.people) return 'Dieser Schlafplatz wird noch gebraucht.'
  if(capacity(rest)<s.food) return 'Hier lagert noch Nahrung.'
  s.buildings=rest.buildings
  s.roads=s.roads.filter(v=>v.id!==id)
  if(s.creative) s.people=beds(s)
  else s.wood+=Math.floor((b?buildings[b.kind].cost:road!.cost)/2)
  return ''
}
export function toggle(s:State,b:Structure) {
  if(!s.buildings.includes(b)||!buildings[b.kind].jobs) return 'Keine Arbeitsstätte.'
  if(!s.creative && b.paused && free(s)<buildings[b.kind].jobs) return 'Zu wenig freie Hände.'
  b.paused=!b.paused
  return ''
}
export function upgrade(s:State,b:Structure) {
  if(!s.buildings.includes(b)||b.level===2||b.kind==='camp'||decoration(b.kind)) return 'Kein weiterer Ausbau möglich.'
  if(!s.creative && (s.skill<10 || s.wood<6)) return 'Du brauchst 10 Erfahrung und 6 Holz.'
  b.level=2
  if(s.creative) s.people=beds(s)
  else s.wood-=6
  return ''
}
export function yieldAt(s:State,b:Structure) {
  let food=0, wood=0, skill=0
  const t=season(s),k=b.kind,bonus=b.level-1+Number(roadAccess(s,b))
  if(!b.paused) {
    if(k==='food') food=[3,4,3,1][t]+Number(nearWater(b)||forest(b))+Number(s.skill>=10)+bonus
    if(k==='fish') food=[3,3,3,1][t]+bonus
    if(k==='lumber') wood=(forest(b)?4:2)+bonus
    if(k==='craft') skill=(rocks(b)?2:1)+bonus
    if(k==='field' && (t===1||t===2)) food=(t===1?4:7)+(nearWater(b)?2:0)+bonus
    if(k==='orchard' && (t===1||t===2)) food=(t===1?3:5)+bonus
    if(k==='kiln') {wood=-1;skill=2+bonus}
  }
  return {food,wood,skill}
}
export function balance(s:State) {
  const t=season(s),meals=Math.ceil(s.people/2),fuel=t===3?2:0
  let food=[2,3,2,1][t]-meals,wood=1-fuel,skill=0
  for(const b of s.buildings) {
    if(b.kind==='kiln') continue
    const v=yieldAt(s,b)
    food+=v.food;wood+=v.wood;skill+=v.skill
  }
  for(const b of s.buildings) if(b.kind==='kiln' && !b.paused && s.wood+wood>0) {
    wood--
    skill+=yieldAt(s,b).skill
  }
  return {food,wood,skill,meals,fuel}
}

export function goals(s:State): [string,number,number][] {
  if(s.age===1) return [
    ['Acker oder Obstgarten',count(s,'field')+count(s,'orchard'),1],
    ['Menschen im Dorf',s.people,12],
    ['Nahrung einlagern',s.food,48],
    ['Erfahrung sammeln',s.skill,40]
  ]
  return [
    ['Nahrungsquelle bauen',count(s,'food')+count(s,'fish'),1],
    ['Holzplatz anlegen',count(s,'lumber'),1],
    ['Schlafplätze schaffen',beds(s),10],
    ['Vorratsgrube anlegen',count(s,'store'),1],
    ['Erfahrung am Werkplatz',s.skill,20],
    ['Winter mit Vorräten beenden',s.winters,1]
  ]
}
export const ready=(s:State)=>goals(s).every(([,n,target])=>n>=target)
export function advance(s:State) {
  if(!ready(s)||s.age!==0) return false
  s.age=1;s.day=Math.ceil(s.day/year)*year;s.safe=0
  return true
}
export function tick(s:State) {
  if(s.creative) {
    s.day++
    return s.day%days===0?[seasons[season(s)]+' beginnt.']:[]
  }
  const events:string[]=[],b=balance(s),before=season(s)
  const good=s.food+b.food>=0 && s.wood+b.wood>=0
  s.food=Math.min(capacity(s),Math.max(0,s.food+b.food))
  s.wood=Math.min(999,Math.max(0,s.wood+b.wood))
  if(s.skill<10 && s.skill+b.skill>=10) events.push('Werkzeuge verbessert. Du kannst jetzt Gebäude ausbauen.')
  s.skill=Math.min(999,s.skill+b.skill)
  s.day++
  const healing=s.buildings.reduce((v,o)=>o.kind==='healer'&&!o.paused?Math.max(v,o.level):v,0)
  s.safe=good && s.food>=22 && s.people<beds(s)?s.safe+1:0
  if(s.safe>=4-healing) {
    s.people++
    s.safe=0
    events.push('Eine Person ist zugezogen.')
  }
  if(s.day%year===0 && s.food>0 && s.wood>0) s.winters++
  if(s.age===1 && !s.settled && ready(s)) {
    s.settled=true
    events.push('Dorfziel erreicht! Du kannst frei weiterbauen.')
  }
  if(before!==season(s)) events.push(seasons[season(s)]+' beginnt.')
  return events
}

export function loadSave(raw:string):State {
  const s:State=JSON.parse(raw)
  if(!s || s.version!==2 || ![0,1].includes(s.age) || !Array.isArray(s.buildings) ||
    (s.creative!==undefined && typeof s.creative!=='boolean') || (s.creative && s.age!==1) ||
    !Array.isArray(s.roads)||s.buildings.length>600||s.roads.length>180||typeof s.settled!=='boolean'||
    ![s.next,s.day,s.people,s.food,s.wood,s.skill,s.safe,s.winters].every(n=>Number.isSafeInteger(n)&&n>=0))
    throw new Error('Unbekannter Spielstand')
  const seen=new Set<number>()
  for(const o of [...s.buildings,...s.roads]) {
    if(!Number.isSafeInteger(o.id)||o.id<1||o.id>=s.next||seen.has(o.id)) throw new Error('Ungültige Kennung')
    seen.add(o.id)
  }
  for(const b of s.buildings) {
    if(typeof b.kind!=='string'|| !Object.hasOwn(buildings,b.kind)||!inside(b)||!Number.isFinite(b.angle)||
      ![1,2].includes(b.level)||typeof b.paused!=='boolean'||buildings[b.kind].age>s.age||
      !onLand(footprint(b))|| (b.kind==='fish'&&!nearWater(b)) ||
      s.buildings.some(a=>a.id<b.id && overlaps(footprint(a),footprint(b)))) throw new Error('Ungültige Platzierung')
  }
  for(const r of s.roads) {
    if(!Array.isArray(r.points)||r.points.length>1500||!r.points.every(inside)||
      r.points.some((v,i)=>i>0&&distance(v,r.points[i-1])>7.01)) throw new Error('Ungültiger Weg')
    const plan=roadPlan({...s,wood:999,roads:[]},r.points)
    if(plan.error||plan.cost!==r.cost) throw new Error('Ungültige Wegkosten')
  }
  if(count(s,'camp')!==1||s.people<1||s.people>beds(s)||s.food>capacity(s)||(!s.creative&&free(s)<0))
    throw new Error('Ungültige Siedlung')
  return s
}
