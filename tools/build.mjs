import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { pathToFileURL } from 'node:url'

const read = path => readFileSync(path, 'utf8')

// A single HTML file that can be opened from disk. Bare module names also work
// inside data URLs, where relative imports would lack a base directory.
export function build() {
  const imports = {}
  for (const file of readdirSync('src').filter(f => f.endsWith('.ts')).sort()) {
    const source = stripTypeScriptTypes(read('src/' + file))
      .replace(/(from\s+|import\s+)(['"])\.\/([\w-]+\.ts)\2/g, '$1$2game/$3$2')
    imports['game/' + file] = 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
  }
  return read('src/index.html')
    .replace('/* STYLE */', () => read('src/style.css'))
    .replace('<!-- MODULES -->', () => '<script type="importmap">' +
      JSON.stringify({imports}) + '</script><script type="module">import "game/main.ts"</script>')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync('dist', { recursive: true })
  writeFileSync('dist/Zeitschichten.html', build())
  console.log('Fertig: dist/Zeitschichten.html')
}
