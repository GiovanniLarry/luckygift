const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000

// Best-effort in-memory state (may reset on cold start / different instances)
const g = globalThis.__LUCKYGIFT__ || (globalThis.__LUCKYGIFT__ = {
  seats: [],
  drawAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
  result: null,
})

function send(res, status, data) {
  res.status(status).setHeader('Content-Type', 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.end(JSON.stringify(data))
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    return res.status(204).end()
  }

  const url = req.headers['x-vercel-original-url'] || req.url || '/'
  const path = url.split('?')[0]

  try {
    if (req.method === 'GET' && path === '/api/state') {
      return send(res, 200, g)
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})

    if (req.method === 'POST' && path === '/api/seat') {
      const name = String(body.name || '').trim().slice(0, 60)
      const photo = typeof body.photo === 'string' ? body.photo : null
      const phone = typeof body.phone === 'string' ? body.phone : null
      const seat = Number(body.seat)
      if (!name || !Number.isInteger(seat) || seat < 0 || seat >= 24) return send(res, 400, { error: 'invalid' })
      if (g.seats.some((s) => s.seat === seat && s.name !== name)) return send(res, 409, { error: 'seat taken' })
      if (g.seats.length >= 24 && !g.seats.some((s) => s.seat === seat)) return send(res, 409, { error: 'full' })
      g.seats = g.seats.filter((s) => s.seat !== seat)
      g.seats.push({ name, photo, seat, phone })
      return send(res, 200, { ok: true, seats: g.seats })
    }

    if (req.method === 'POST' && path === '/api/stand') {
      const seat = Number(body.seat)
      const name = String(body.name || '')
      g.seats = g.seats.filter((s) => !(s.seat === seat && s.name === name))
      return send(res, 200, { ok: true, seats: g.seats })
    }

    if (req.method === 'POST' && path === '/api/draw') {
      g.result = {
        winnerSeat: Number(body.winnerSeat),
        winnerName: String(body.winnerName || ''),
        giftNumber: Number(body.giftNumber),
        drawnAt: new Date().toISOString(),
      }
      g.drawAt = new Date(Date.now() - 5000).toISOString()
      return send(res, 200, { ok: true, result: g.result })
    }

    if (req.method === 'POST' && path === '/api/reset-timer') {
      g.drawAt = new Date(Date.now() + TEN_DAYS_MS).toISOString()
      return send(res, 200, { ok: true, drawAt: g.drawAt })
    }

    if (req.method === 'POST' && path === '/api/set-draw-time') {
      g.drawAt = body.drawAt || new Date(Date.now() - 5000).toISOString()
      return send(res, 200, { ok: true, drawAt: g.drawAt })
    }

    if (req.method === 'POST' && path === '/api/clear-result') {
      g.result = null
      return send(res, 200, { ok: true })
    }

    if (req.method === 'POST' && path === '/api/clear-seats') {
      g.seats = []
      return send(res, 200, { ok: true })
    }

    if (req.method === 'POST' && path === '/api/clear-all') {
      g.seats = []
      g.result = null
      g.drawAt = new Date(Date.now() + TEN_DAYS_MS).toISOString()
      return send(res, 200, { ok: true })
    }

    return send(res, 404, { error: 'not found' })
  } catch (e) {
    console.error(e)
    return send(res, 500, { error: 'server error' })
  }
}
