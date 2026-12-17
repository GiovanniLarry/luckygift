export type SeatedUser = { name: string; photo: string | null; seat: number; phone?: string | null }
export type DrawResult = { winnerSeat: number; winnerName: string; giftNumber: number; drawnAt: string }

const SEATS_KEY = 'luckygift_seated_users'
const DRAW_AT_KEY = 'luckygift_draw_at'
const DRAW_RESULT_KEY = 'luckygift_draw_result'
const DEFAULT_DRAW_MS = 10 * 24 * 60 * 60 * 1000

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || ''

function readJSON<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback }
}

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  })
  if (!res.ok) throw new Error(`api ${res.status}`)
  return res.json() as Promise<T>
}

let useApi: boolean | null = null
async function hasApi(): Promise<boolean> {
  if (API_BASE) return true
  if (useApi !== null) return useApi
  try {
    const res = await fetch('/api/state', { method: 'GET' })
    useApi = res.ok
  } catch {
    useApi = false
  }
  return useApi
}

export const isSupabaseConfigured = false // kept for compatibility; using Node API/memory

export async function fetchSeatedUsers(): Promise<SeatedUser[]> {
  if (await hasApi()) {
    const state = await api<{ seats: SeatedUser[] }>('/api/state')
    return state.seats || []
  }
  return readJSON<SeatedUser[]>(SEATS_KEY, [])
}

export async function saveSeatedUser(user: SeatedUser): Promise<void> {
  if (await hasApi()) { await api('/api/seat', { method: 'POST', body: JSON.stringify(user) }); return }
  const list = readJSON<SeatedUser[]>(SEATS_KEY, [])
  const next = [...list.filter((u) => u.seat !== user.seat), user]
  localStorage.setItem(SEATS_KEY, JSON.stringify(next))
}

export async function removeSeatedUser(seat: number, name: string): Promise<void> {
  if (await hasApi()) { await api('/api/stand', { method: 'POST', body: JSON.stringify({ seat, name }) }); return }
  const list = readJSON<SeatedUser[]>(SEATS_KEY, [])
  localStorage.setItem(SEATS_KEY, JSON.stringify(list.filter((u) => !(u.seat === seat && u.name === name))))
}

export async function clearSeatedUsers(): Promise<void> {
  if (await hasApi()) { await api('/api/clear-seats', { method: 'POST', body: '{}' }); return }
  localStorage.removeItem(SEATS_KEY)
}

export async function fetchDrawState(): Promise<{ drawAt: string | null; result: DrawResult | null }> {
  if (await hasApi()) {
    const state = await api<{ drawAt: string | null; result: DrawResult | null }>('/api/state')
    return { drawAt: state.drawAt ?? null, result: state.result ?? null }
  }
  const result = readJSON<DrawResult | null>(DRAW_RESULT_KEY, null)
  return { drawAt: localStorage.getItem(DRAW_AT_KEY), result }
}

export async function ensureDrawAt(): Promise<string> {
  if (await hasApi()) {
    const state = await api<{ drawAt: string }>('/api/state')
    return state.drawAt
  }
  const existing = localStorage.getItem(DRAW_AT_KEY)
  if (existing) return existing
  const created = new Date(Date.now() + DEFAULT_DRAW_MS).toISOString()
  localStorage.setItem(DRAW_AT_KEY, created)
  return created
}

export async function saveDrawResult(result: DrawResult): Promise<void> {
  if (await hasApi()) { await api('/api/draw', { method: 'POST', body: JSON.stringify(result) }); return }
  localStorage.setItem(DRAW_RESULT_KEY, JSON.stringify(result))
}

export async function resetDrawTimer(): Promise<string> {
  if (await hasApi()) {
    const r = await api<{ drawAt: string }>('/api/reset-timer', { method: 'POST', body: '{}' })
    return r.drawAt
  }
  const created = new Date(Date.now() + DEFAULT_DRAW_MS).toISOString()
  localStorage.setItem(DRAW_AT_KEY, created)
  return created
}

export async function setDrawTimePast(): Promise<void> {
  if (await hasApi()) { await api('/api/set-draw-time', { method: 'POST', body: JSON.stringify({ drawAt: new Date(Date.now() - 5000).toISOString() }) }); return }
  localStorage.setItem(DRAW_AT_KEY, new Date(Date.now() - 5000).toISOString())
}

export async function clearDrawResult(): Promise<void> {
  if (await hasApi()) { await api('/api/clear-result', { method: 'POST', body: '{}' }); return }
  localStorage.removeItem(DRAW_RESULT_KEY)
}

export async function clearAllShared(): Promise<void> {
  if (await hasApi()) { await api('/api/clear-all', { method: 'POST', body: '{}' }); return }
  localStorage.removeItem(SEATS_KEY)
  localStorage.removeItem(DRAW_RESULT_KEY)
  localStorage.removeItem(DRAW_AT_KEY)
}
