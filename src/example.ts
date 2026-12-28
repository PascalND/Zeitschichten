import { start, build, addRoad } from './sim.ts'
import type { Kind } from './sim.ts'
import { route } from './map.ts'

// A fully editable demonstration using the same placement rules as a player.
export function example() {
  const s=start(true)
  s.day=6
  const sites:[Kind,number,number,number][]=[
    ['hut',-81,-76,22],['fish',146,1,-23],['healer',64,-98,53],
    ['hut',-149,103,50],['field',122,148,26],['lumber',-223,-21,10],
    ['orchard',-43,150,33],['craft',113,-210,-24],['kiln',389,-30,20],
    ['food',419,115,10],['hut',-188,-164,69],['hut',-67,-209,50],
    ['torch',187,32,0],['torch',373,27,0],['flowers',-117,181,0]
  ]
  for(const [kind,x,y,a] of sites) {
    const error=build(s,kind,{x,y},a)
    if(error) throw new Error(kind+' · '+error)
  }
  for(const path of [route({x:-260,y:38},{x:450,y:50},{x:130,y:66}),
    route({x:-22,y:51},{x:-16,y:-240},{x:37,y:-65})]) {
    const error=addRoad(s,path)
    if(error) throw new Error(error)
  }
  return s
}
