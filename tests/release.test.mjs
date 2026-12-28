import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {build as bundle} from '../tools/build.mjs'
import {start,build,upgrade,beds,tick,year,loadSave,moveBuilding,dismantle,addRoad} from '../src/sim.ts'
import {water} from '../src/map.ts'
import {example} from '../src/example.ts'

test('Free build has an independent state and waives all resource and labor checks',()=>{
  const story=start(),free=start(true)
  assert.equal(free.wood,0)
  assert.equal(moveBuilding(free,1,{x:620,y:90},49),'')
  assert.ok(moveBuilding(story,1,{x:620,y:90},49))
  for(let i=0;i<5;i++) assert.equal(build(free,'field',{x:-180*i,y:270},68),'')
  assert.equal(build(free,'hut',{x:-350,y:90},72),'')
  const home=free.buildings.at(-1)
  assert.equal(upgrade(free,home),'')
  assert.equal(free.people,beds(free))
  assert.equal(dismantle(free,home.id),'')
  assert.equal(addRoad(free,[{x:0,y:20},{x:500,y:20}]),'')
  assert.equal(free.roads[0].cost,0)
  for(let i=0;i<year;i++)tick(free)
  assert.equal(free.wood,0)
  assert.deepEqual(loadSave(JSON.stringify(free)),free)
  assert.deepEqual(story,start())
})
test('Example village is playable, editable and includes a real river crossing',()=>{
  const v=example()
  assert.equal(v.buildings.length,16)
  assert.ok(v.roads.some(r=>r.points.some(water)))
  assert.deepEqual(loadSave(JSON.stringify(v)),v)
  assert.equal(dismantle(v,v.roads[0].id),'')
  assert.ok(v.creative)
})
test('All bundled browser modules parse, imports resolve and assets are self-contained',()=>{
  const html=bundle()
  assert.ok(!html.includes('<!-- MODULES -->')&&!html.includes('/* STYLE */'))
  assert.doesNotMatch(html,/<(?:script|link|img|audio)[^>]*(?:src|href)="https?:/i)
  const {imports}=JSON.parse(html.match(/<script type="importmap">(.+?)<\/script>/s)[1])
  assert.ok(imports['game/main.ts'] && imports['game/audio.ts'] && imports['game/example.ts'])
  for(const [name,url] of Object.entries(imports)) {
    assert.ok(url.startsWith('data:text/javascript;base64,'))
    const text=Buffer.from(url.split(',')[1],'base64').toString('utf8')
    for(const [,target] of text.matchAll(/from\s+['"]([^'"]+)['"]/g)) assert.ok(imports[target],name+' -> '+target)
    const result=spawnSync(process.execPath,['--check','--input-type=module'],{input:text,encoding:'utf8'})
    assert.equal(result.status,0,result.stderr)
    if(name==='game/main.ts') {
      const content=html+text
      for(const [,id] of text.matchAll(/\bel\('([^']+)'\)/g)) assert.ok(content.includes('id="'+id+'"'),'Missing '+id)
    }
  }
})
