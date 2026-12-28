// Zero-dependency development server, bound to loopback.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain',
}
const port = Number(process.env.PORT || 4175)
http
  .createServer(async (req, res) => {
    try {
      let file = new URL(req.url, 'http://localhost').pathname
      if (file === '/') file = '/index.html'
      if (!/^\/(index\.html|(assets|src)\/[\w.-]+)$/.test(file)) throw Error()
      const body = await readFile(new URL('.' + file, import.meta.url))
      res.writeHead(200, { 'Content-Type': types[extname(file)], 'Content-Length': body.length })
      res.end(body)
    } catch {
      res.writeHead(404).end()
    }
  })
  .listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
