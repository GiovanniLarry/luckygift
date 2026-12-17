import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(__dirname, 'dist')
const PORT = process.env.PORT || 3000

const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000

const state = {
  seats: [], // {name, photo, seat, phone}
  drawAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
  result: null, // {winnerSeat, winnerName, giftNumber, drawnAt}
}

function json(res, status, data) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = ''
    req.on('data', (chunk) => { data += chunk; if (data.length > 5_000_000) { reject(new Error('too large')); req.destroy(); } })
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}) } catch (e) { reject(e) }
    })
    req.on('error', reject)
  })
}

function getContentType(file) {
  const ext = path.extname(file).toLowerCase()
  return ({
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.ico': 'image/x-icon',
    '.json': 'application/json',
    '.webp': 'image/webp',
  })[ext] || 'application/octet-stream'
}

function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`)
  let reqPath = decodeURIComponent(url.pathname)
  if (reqPath === '/') reqPath = '/index.html'
  const filePath = path.join(distDir, reqPath)
  const safe = path.normalize(filePath)
  if (!safe.startsWith(path.normalize(distDir))) {
    res.writeHead(403); res.end('Forbidden'); return
  }
  const tryFile = (p) => {
    fs.readFile(p, (err, data) => {
      if (err) {
        // SPA fallback
        fs.readFile(path.join(distDir, 'index.html'), (err2, html) => {
          if (err2) { res.writeHead(404); res.end('Not found'); return }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
          res.end(html)
        })
        return
      }
      res.writeHead(200, { 'Content-Type': getContentType(p) })
      res.end(data)
    })
  }
  tryFile(safe)
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`)
  const { pathname } = url

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    res.end()
    return
  }

  try {
    if (req.method === 'GET' && pathname === '/api/state') {
      return json(res, 200, state)
    }

    if (req.method === 'POST' && pathname === '/api/seat') {
      const body = await readBody(req)
      const name = String(body.name || '').trim().slice(0, 60)
      const photo = typeof body.photo === 'string' ? body.photo : null
      const phone = typeof body.phone === 'string' ? body.phone : null
      const seat = Number(body.seat)
      if (!name || !Number.isInteger(seat) || seat < 0 || seat >= 24) return json(res, 400, { error: 'invalid' })
      if (state.seats.some((s) => s.seat === seat && s.name !== name)) return json(res, 409, { error: 'seat taken' })
      if (state.seats.length >= 24 && !state.seats.some((s) => s.seat === seat)) return json(res, 409, { error: 'full' })
      state.seats = state.seats.filter((s) => s.seat !== seat)
      state.seats.push({ name, photo, seat, phone })
      return json(res, 200, { ok: true, seats: state.seats })
    }

    if (req.method === 'POST' && pathname === '/api/stand') {
      const body = await readBody(req)
      const seat = Number(body.seat)
      const name = String(body.name || '')
      state.seats = state.seats.filter((s) => !(s.seat === seat && s.name === name))
      return json(res, 200, { ok: true, seats: state.seats })
    }

    if (req.method === 'POST' && pathname === '/api/draw') {
      const body = await readBody(req)
      const winnerSeat = Number(body.winnerSeat)
      const winnerName = String(body.winnerName || '')
      const giftNumber = Number(body.giftNumber)
      if (!winnerName || !Number.isInteger(giftNumber)) return json(res, 400, { error: 'invalid' })
      state.result = { winnerSeat, winnerName, giftNumber, drawnAt: new Date().toISOString() }
      state.drawAt = new Date(Date.now() - 5000).toISOString()
      return json(res, 200, { ok: true, result: state.result })
    }

    if (req.method === 'POST' && pathname === '/api/reset-timer') {
      state.drawAt = new Date(Date.now() + TEN_DAYS_MS).toISOString()
      return json(res, 200, { ok: true, drawAt: state.drawAt })
    }

    if (req.method === 'POST' && pathname === '/api/set-draw-time') {
      const body = await readBody(req)
      state.drawAt = body.drawAt || new Date(Date.now() - 5000).toISOString()
      return json(res, 200, { ok: true, drawAt: state.drawAt })
    }

    if (req.method === 'POST' && pathname === '/api/clear-result') {
      state.result = null
      return json(res, 200, { ok: true })
    }

    if (req.method === 'POST' && pathname === '/api/clear-seats') {
      state.seats = []
      return json(res, 200, { ok: true })
    }

    if (req.method === 'POST' && pathname === '/api/clear-all') {
      state.seats = []
      state.result = null
      state.drawAt = new Date(Date.now() + TEN_DAYS_MS).toISOString()
      return json(res, 200, { ok: true, state })
    }

    // static files / SPA
    return serveStatic(req, res)
  } catch (e) {
    console.error(e)
    return json(res, 500, { error: 'server error' })
  }
})

server.listen(PORT, () => {
  console.log(`LuckyGift server running on http://localhost:${PORT}`)
})
