import { kv } from '@vercel/kv'

const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000
const KEY = 'luckygift_state'

const mem = globalThis.__LUCKYGIFT__ || (globalThis.__LUCKYGIFT__ = {
  seats: [],
  drawAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(),
  result: null,
})

const hasKV = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)

async function getState() {
  if (!hasKV) return mem
  const s = await kv.get(KEY)
  if (s && typeof s === 'object') return s
  const init = { seats: [], drawAt: new Date(Date.now() + TEN_DAYS_MS).toISOString(), result: null }
  await kv.set(KEY, init)
  return init
}

async function setState(next) {
  if (!hasKV) { Object.assign(mem, next); return mem }
  await kv.set(KEY, next)
  return next
}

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
    const state = await getState()

    if (req.method === 'GET' && path === '/api/state') {
      return send(res, 200, state)
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})

    if (req.method === 'POST' && path === '/api/seat') {
      const name = String(body.name || '').trim().slice(0, 60)
      const photo = typeof body.photo === 'string' ? body.photo : null
      const phone = typeof body.phone === 'string' ? body.phone : null
      const seat = Number(body.seat)
      if (!name || !Number.isInteger(seat) || seat < 0 || seat >= 24) return send(res, 400, { error: 'invalid' })
      if (state.seats.some((s) => s.seat === seat && s.name !== name)) return send(res, 409, { error: 'seat taken' })
      if (state.seats.length >= 24 && !state.seats.some((s) => s.seat === seat)) return send(res, 409, { error: 'full' })
      state.seats = state.seats.filter((s) => s.seat !== seat)
      state.seats.push({ name, photo, seat, phone })
      await setState(state)
      return send(res, 200, { ok: true, seats: state.seats })
    }

    if (req.method === 'POST' && path === '/api/stand') {
      const seat = Number(body.seat)
      const name = String(body.name || '')
      state.seats = state.seats.filter((s) => !(s.seat === seat && s.name === name))
      await setState(state)
      return send(res, 200, { ok: true, seats: state.seats })
    }

    if (req.method === 'POST' && path === '/api/draw') {
      state.result = { winnerSeat: Number(body.winnerSeat), winnerName: String(body.winnerName || ''), giftNumber: Number(body.giftNumber), drawnAt: new Date().toISOString() }
      state.drawAt = new Date(Date.now() - 5000).toISOString()
      await setState(state)
      return send(res, 200, { ok: true, result: state.result })
    }

    if (req.method === 'POST' && path === '/api/reset-timer') {
      state.drawAt = new Date(Date.now() + TEN_DAYS_MS).toISOString()
      await setState(state)
      return send(res, 200, { ok: true, drawAt: state.drawAt })
    }

    if (req.method === 'POST' && path === '/api/set-draw-time') {
      state.drawAt = body.drawAt || new Date(Date.now() - 5000).toISOString()
      await setState(state)
      return send(res, 200, { ok: true, drawAt: state.drawAt })
    }

    if (req.method === 'POST' && path === '/api/clear-result') {
      state.result = null
      await setState(state)
      return send(res, 200, { ok: true })
    }

    if (req.method === 'POST' && path === '/api/clear-seats') {
      state.seats = []
      await setState(state)
      return send(res, 200, { ok: true })
    }

    if (req.method === 'POST' && path === '/api/clear-all') {
      state.seats = []
      state.result = null
      state.drawAt = new Date(Date.now() + TEN_DAYS_MS).toISOString()
      await setState(state)
      return send(res, 200, { ok: true })
    }

    return send(res, 404, { error: 'not found' })
  } catch (e) {
    console.error(e)
    return send(res, 500, { error: 'server error' })
  }
}
