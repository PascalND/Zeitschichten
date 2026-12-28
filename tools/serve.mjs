import { createServer } from 'node:http'
import { build } from './build.mjs'

const port = Number(process.env.PORT ?? 4173)
createServer((req, res) => {
  if (req.url !== '/' && req.url !== '/index.html') return res.writeHead(404).end()
  try {
    const html = build()
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store'})
    res.end(html)
  } catch (error) {
    console.error(error)
    res.writeHead(500).end('Build fehlgeschlagen. Siehe Terminal.')
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
