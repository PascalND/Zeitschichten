export const columns = 25, rows = 21, size = columns * rows
export const center = 10 * columns + 12
export const tiles = Array.from({length: size}, (_, i) => i)
export type Land = 'meadow' | 'wood' | 'rock' | 'water'
export const landNames = { meadow:'Wiese', wood:'Wald', rock:'Fels', water:'Fluss' }

// Pointy hexes, compressed vertically for the oblique view.
export function position(id: number) {
  const row = Math.floor(id / columns)
  return {x:(id % columns - 12 + (row % 2) / 2) * 112, y:(row - 10) * 66}
}
export const river = (y:number) => 402 - 106 * Math.cos((y - 40) / 155) + 52 * Math.sin(y / 85)

export function noise(i:number, salt = 0) {
  let n = Math.imul(i + 314159, 1597334677) ^ Math.imul(salt + 617, 3812015801)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function distance(a:number, b:number) {
  const p = position(a), q = position(b)
  const dy = Math.abs(p.y - q.y) / 66
  return Math.max(dy, Math.abs(p.x - q.x) / 112 + dy / 2)
}

export const neighbours = tiles.map(i => tiles.filter(j => distance(i,j) === 1))
export const terrain: Land[] = tiles.map(i => {
  const {x,y} = position(i)
  if (Math.abs(x-river(y)) < 99) return 'water'
  const d = distance(i, center)
  if (d < 2) return 'meadow'
  if (d === 2) {
    if (x < -100 || (x === 0 && y < 0)) return 'wood'
    if (x > 0 && y < 0) return 'rock'
    return 'meadow'
  }
  const ridge = Math.sin(x / 188 - y / 123) + Math.cos(y / 89)
  if (ridge < -1.32 || noise(i,4) < 0.075) return 'rock'
  return noise(i,6) < 0.53 + ridge * 0.18 ? 'wood' : 'meadow'
})
export const riverside = tiles.map(i => terrain[i] !== 'water' && neighbours[i].some(j => terrain[j] === 'water'))
