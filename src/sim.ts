import { center, columns, distance, neighbours, riverside, size, terrain, tiles } from './map.ts'
import type { Land } from './map.ts'

export const seasons = ['Frühling','Sommer','Herbst','Winter']
export const chapters = ['Altsteinzeit','Jungsteinzeit']
export const days = 6
export const year = days * 4
export const season = (s:State) => Math.floor(s.day / days) % 4
export const buildings = {
  camp:    {name:'Feuerstelle', cost:0, jobs:0, help:'Das Herz des Lagers.'},
  food:    {name:'Sammelplatz', cost:4, jobs:2, help:'Wiese oder Wald. Am Ufer gibt es täglich 1 Nahrung mehr.'},
  lumber:  {name:'Holzplatz', cost:3, jobs:1, help:'Im Wald. Liefert täglich 3 Holz.'},
  hut:     {name:'Unterstand', cost:6, jobs:0, help:'Auf einer Wiese. Schützt 4 weitere Menschen.'},
  craft:   {name:'Werkplatz', cost:5, jobs:1, help:'Auf Wiese oder Fels. Täglich 1 Erfahrung, auf Fels 2.'},
  store:   {name:'Vorratsgrube', cost:4, jobs:0, help:'Auf einer Wiese. Erhöht den Vorrat um 36 Nahrung.'},
  path:    {name:'Pfad', cost:2, jobs:0, help:'Am Rand des Gebiets. Erschließt alle angrenzenden Landfelder.'},
  field:   {name:'Acker', cost:6, jobs:2, help:'Auf einer Uferwiese. Liefert im Sommer 5, im Herbst 9 Nahrung pro Tag.'}
}
export type Kind = keyof typeof buildings
export type Structure = {tile:number, kind:Kind}
export type State = {
  version:1, day:number, age:0|1, people:number, food:number, wood:number,
  skill:number, safe:number, buildings:Structure[], winters:number, settled:boolean
}
export function start():State {
  return {version:1, day:0, age:0, people:6, food:22, wood:16, skill:0, safe:0, winters:0, settled:false,
    buildings:[{tile:center,kind:'camp'}, {tile:center-columns-1,kind:'hut'}]}
}
export const count = (s:State, kind:Kind) => s.buildings.filter(b => b.kind === kind).length
export const beds = (s:State) => 2 + count(s,'hut') * 4
export const capacity = (s:State) => 36 + count(s,'store') * 36
export const free = (s:State) => s.people - s.buildings.reduce((n,b) => n + buildings[b.kind].jobs, 0)
export const owned = (s:State, id:number) => distance(center,id) <= 2 ||
  s.buildings.some(b => b.kind === 'path' && distance(b.tile,id) <= 1)
export const inMap = (id:number) => Number.isInteger(id) && id >= 0 && id < size
export const unlocked = (s:State, k:Kind) => k !== 'camp' && (k !== 'field' || s.age === 1)

function terrainError(kind:Kind, land:Land, bank:boolean):string {
  if (land === 'water') return 'Der Fluss muss frei bleiben.'
  if (kind === 'lumber' && land !== 'wood') return 'Wähle ein Waldstück.'
  if (kind === 'field' && (!bank || land !== 'meadow')) return 'Wähle eine Wiese direkt am Fluss.'
  if ((kind === 'hut' || kind === 'store') && land !== 'meadow') return 'Wähle eine freie Wiese.'
  if (kind === 'craft' && land === 'wood') return 'Wähle Fels oder Wiese.'
  if (kind === 'food' && land === 'rock') return 'Wähle Wiese oder Wald.'
  return ''
}

export function reason(s:State, kind:Kind, id:number) {
  if (!unlocked(s,kind)) return 'Noch nicht verfügbar.'
  if (!inMap(id)) return 'Außerhalb der Karte.'
  if (s.buildings.some(b => b.tile === id)) return 'Hier steht schon etwas.'
  if (!owned(s,id)) return 'Erschließe dieses Gebiet zuerst mit einem Pfad.'
  const wrong = terrainError(kind, terrain[id], riverside[id])
  if (wrong) return wrong
  if (kind === 'path' && !neighbours[id].some(n => terrain[n] !== 'water' && !owned(s,n)))
    return 'Wähle ein Randfeld, das neues Land erschließt.'
  if (free(s) < buildings[kind].jobs) return 'Zu wenig freie Hände. Schaffe Platz für Zuzug oder baue eine Arbeitsstätte zurück.'
  if (s.wood < buildings[kind].cost) return 'Noch zu wenig Holz. Lass etwas Zeit vergehen.'
  return ''
}
export function build(s:State, kind:Kind, id:number):string {
  const error = reason(s,kind,id)
  if (error) return error
  s.wood -= buildings[kind].cost
  s.buildings.push({tile:id,kind})
  return ''
}
export function dismantle(s:State, id:number):string {
  const b = s.buildings.find(b => b.tile === id)
  if (!b || b.kind === 'camp') return 'Die Feuerstelle bleibt bestehen.'
  if (b.kind === 'hut' && beds(s)-4 < s.people) return 'Dieser Schlafplatz wird noch gebraucht.'
  if (b.kind === 'store' && capacity(s)-36 < s.food) return 'In der Grube lagert noch Nahrung.'
  const rest = {...s, buildings:s.buildings.filter(v => v !== b)}
  if (b.kind === 'path') {
    // Replay the paths to reject disconnected chains, including cycles.
    const connected = new Set(tiles.filter(t => distance(t,center) <= 2))
    let changed = true
    while (changed) {
      changed = false
      for (const p of rest.buildings) if (p.kind === 'path' && connected.has(p.tile)) {
        for (const n of neighbours[p.tile]) if (!connected.has(n)) {connected.add(n); changed = true}
      }
    }
    if (rest.buildings.some(v => !connected.has(v.tile))) return 'Dieser Pfad verbindet noch andere Bauplätze.'
  }
  s.buildings = rest.buildings
  s.wood += Math.floor(buildings[b.kind].cost / 2)
  return ''
}

export function balance(s:State) {
  const t = season(s)
  let food = [2,3,2,1][t], wood = 1, skill = 0
  for (const {kind,tile} of s.buildings) {
    if (kind === 'food') food += [3,4,3,1][t] + Number(riverside[tile]) + Number(s.skill >= 10)
    if (kind === 'lumber') wood += 3
    if (kind === 'craft') skill += terrain[tile] === 'rock' ? 2 : 1
    if (kind === 'field') food += [0,5,9,0][t]
  }
  const meals = Math.ceil(s.people / 2)
  const fuel = t === 3 ? 2 : 0
  return {food:food-meals, wood:wood-fuel, skill, meals, fuel}
}

export function goals(s:State): [string,number,number][] {
  if (s.age === 1) return [
    ['Acker am Fluss anlegen', count(s,'field'), 1],
    ['Menschen im Dorf',s.people,12],
    ['Nahrung einlagern',s.food,48],
    ['Erfahrung sammeln',s.skill,40]
  ]
  return [
    ['Sammelplatz errichten',count(s,'food'),1],
    ['Holzplatz im Wald anlegen',count(s,'lumber'),1],
    ['Schlafplätze schaffen',beds(s),10],
    ['Vorratsgrube anlegen',count(s,'store'),1],
    ['Erfahrung am Werkplatz',s.skill,20],
    ['Winter mit Vorräten beenden',s.winters,1]
  ]
}
export const ready = (s:State) => goals(s).every(([,n,target]) => n >= target)
export function advance(s:State):boolean {
  if (!ready(s) || s.age !== 0) return false
  s.age = 1
  s.day = Math.ceil(s.day/year) * year
  s.safe = 0
  return true
}
export function tick(s:State):string[] {
  const events:string[] = []
  const b = balance(s), before = season(s)
  const good = s.food + b.food >= 0 && s.wood + b.wood >= 0
  s.food = Math.min(capacity(s), Math.max(0, s.food + b.food))
  s.wood = Math.min(999, Math.max(0, s.wood + b.wood))
  if (s.skill < 10 && s.skill+b.skill >= 10) events.push('Bessere Werkzeuge! Jeder Sammelplatz bringt täglich eine zusätzliche Ration.')
  s.skill = Math.min(999, s.skill + b.skill)
  s.day++
  s.safe = good && s.food >= 22 && s.people < beds(s) ? s.safe+1 : 0
  if (s.safe >= 4) {
    s.people++
    s.safe = 0
    events.push('Eine Person hat sich der Gemeinschaft angeschlossen.')
  }
  if (s.day % year === 0 && s.food > 0 && s.wood > 0) s.winters++
  if (s.age === 1 && !s.settled && ready(s)) {
    s.settled = true
    events.push('Ein Dorf am Fluss! Das zweite Kapitel ist geschafft. Du kannst weiterbauen.')
  }
  if (before !== season(s)) events.push(seasons[season(s)] + ' beginnt.')
  return events
}

export function loadSave(raw:string):State {
  const s:State = JSON.parse(raw)
  if (!s || s.version !== 1 || ![0,1].includes(s.age) || !Array.isArray(s.buildings) ||
      s.buildings.length > size || typeof s.settled !== 'boolean' ||
      ![s.day,s.people,s.food,s.wood,s.skill,s.safe,s.winters].every(n => Number.isSafeInteger(n) && n >= 0))
    throw new Error('Unbekannter Spielstand')
  const seen = new Set<number>()
  for (const b of s.buildings) {
    if (!inMap(b.tile) || seen.has(b.tile) || !Object.hasOwn(buildings,b.kind) ||
        (b.kind === 'camp' ? b.tile !== center : !unlocked(s,b.kind)) ||
        terrainError(b.kind,terrain[b.tile],riverside[b.tile])) throw new Error('Ungültiger Bauplatz')
    seen.add(b.tile)
  }
  if (count(s,'camp') !== 1 || s.people < 1 || s.people > beds(s) || s.food > capacity(s) ||
      free(s) < 0 || !s.buildings.every(b => owned(s,b.tile))) throw new Error('Ungültige Siedlung')
  return s
}
