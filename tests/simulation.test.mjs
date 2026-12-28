import test from 'node:test'
import assert from 'node:assert/strict'
import {center, neighbours, terrain, riverside, tiles, distance} from '../src/map.ts'
import {start, tick, free, build, advance, reason, ready, year, season, balance, loadSave, dismantle, owned, capacity} from '../src/sim.ts'

function place(s,kind,filter=()=>true) {
  const tile=tiles.find(i=>filter(i) && !reason(s,kind,i))
  assert.ok(tile!==undefined, 'Kein Platz für '+kind)
  assert.equal(build(s,kind,tile),'')
  return tile
}
function wait(s,days) { for(let i=0;i<days;i++) tick(s) }

test('Nachbarn sind symmetrisch und der Start hat alle nötigen Ressourcen',()=>{
  assert.equal(neighbours[center].length,6)
  for(const id of tiles) for(const n of neighbours[id]) assert.ok(neighbours[n].includes(id))
  for(const land of ['wood','meadow','rock','water'])
    assert.ok(tiles.some(i=>terrain[i]===land && distance(i,center)<=2))
})
test('Verbotene Aktionen kosten nichts',()=>{
  const s=start()
  assert.ok(build(s,'hut',center))
  assert.ok(build(s,'lumber',center+1))
  assert.ok(build(s,'store',center+2))
  assert.ok(build(s,'field',center+1))
  assert.ok(build(s,'food',-1))
  assert.ok(build(s,'hut',0))
  assert.ok(dismantle(s,center))
  assert.ok(dismantle(s,s.buildings[1].tile))
  assert.equal(advance(s),false)
  assert.deepEqual(s,start())
})
test('Ohne Holz oder freie Hände gibt es keinen Baukredit',()=>{
  const s=start()
  for(let i=0;i<3;i++) place(s,'food')
  assert.equal(free(s),0)
  assert.ok(build(s,'lumber',center-2))
  assert.ok(build(s,'hut',center+1))
})
test('Ufer und Werkzeuge erhöhen den Ertrag, Winter braucht Brennholz',()=>{
  const a=start(), b=start()
  place(a,'food',i=>riverside[i])
  place(b,'food',i=>!riverside[i])
  assert.equal(balance(a).food-balance(b).food,1)
  b.skill=10
  assert.equal(balance(a).food,balance(b).food)
  wait(a,18)
  assert.equal(season(a),3)
  assert.equal(balance(a).wood,-1)
  assert.ok(a.food<=capacity(a))
})
test('Pfade öffnen neue Flächen und bleiben bei abhängigen Gebäuden erhalten',()=>{
  const s=start()
  const t=place(s,'path',i=>neighbours[i].some(j=>!owned(s,j)&&terrain[j]==='meadow'))
  const extra=place(s,'hut',i=>distance(i,center)>2)
  assert.ok(owned(s,extra))
  assert.ok(dismantle(s,t))
  assert.equal(dismantle(s,extra),'')
  assert.equal(dismantle(s,t),'')
  assert.equal(owned(s,extra),false)
})
test('Komplette Partie mit Startbudget, zwei Epochen und Dorfziel',()=>{
  const s=start()
  place(s,'food',i=>!riverside[i] && terrain[i]==='wood')
  place(s,'lumber')
  place(s,'hut',i=>!riverside[i])
  wait(s,2)
  place(s,'craft',i=>terrain[i]==='rock')
  wait(s,1)
  place(s,'store',i=>!riverside[i])
  wait(s,year-4)
  assert.equal(ready(s),false)
  tick(s)
  assert.equal(advance(s),true)
  assert.equal(advance(s),false)
  place(s,'field')
  place(s,'hut')
  wait(s,year)
  assert.equal(s.settled,true)
  assert.ok(s.people>=12)
  assert.equal(loadSave(JSON.stringify(s)).settled,true)
})
test('Eine Pause im Aufbau verursacht keine Sackgasse',()=>{
  const s=start()
  wait(s,year*12)
  place(s,'food')
  place(s,'lumber')
  wait(s,year)
  assert.ok(s.food>0 && s.wood>0)
})
test('Speichern und Fortsetzen bleiben deterministisch',()=>{
  const a=start()
  place(a,'lumber')
  place(a,'food')
  wait(a,9)
  const b=loadSave(JSON.stringify(a))
  wait(a,350)
  wait(b,350)
  assert.deepEqual(a,b)
})
test('Defekte und unbekannte Spielstände werden abgelehnt',()=>{
  for(const update of [{version:9},{food:-4},{people:50},{wood:null},{buildings:[]},
    {buildings:[{tile:center,kind:'camp'},{tile:center,kind:'hut'}]}])
    assert.throws(()=>loadSave(JSON.stringify({...start(),...update})))
  assert.throws(()=>loadSave('{'))
})
