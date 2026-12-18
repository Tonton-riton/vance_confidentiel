import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(__dirname, 'dist')
const indexHtmlPath = path.join(distDir, 'index.html')
const port = Number(process.env.PORT) || 3000

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0]
  let decodedPath = '/'
  try {
    decodedPath = decodeURIComponent(urlPath)
  } catch {
    res.writeHead(400)
    res.end('Bad Request')
    return
  }

  const candidatePath = path.normalize(
    path.join(distDir, decodedPath === '/' ? 'index.html' : decodedPath),
  )

  const safePath = candidatePath.startsWith(distDir)
    ? candidatePath
    : indexHtmlPath

  const fileToServe =
    fs.existsSync(safePath) && fs.statSync(safePath).isFile()
      ? safePath
      : indexHtmlPath

  if (!fs.existsSync(fileToServe)) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(
      'Dossier dist/ introuvable. Assurez-vous que Build Command sur Render est : npm install && npm run build',
    )
    return
  }

  const ext = path.extname(fileToServe).toLowerCase()
  const contentType = MIME_TYPES[ext] || 'application/octet-stream'
  const isAsset = fileToServe.includes(`${path.sep}assets${path.sep}`)

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': isAsset
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
  })

  fs.createReadStream(fileToServe).pipe(res)
})

server.listen(port, '0.0.0.0', () => {
  console.log(`VANCE Archives server running on http://0.0.0.0:${port}`)
})
