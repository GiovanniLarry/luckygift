import { getSupabase, isSupabaseConfigured } from '@/lib/supabase'

export type SeatedUser = { name: string; photo: string | null; seat: number; phone?: string | null }
export type DrawResult = { winnerSeat: number; winnerName: string; giftNumber: number; drawnAt: string }

const SEATS_KEY = 'luckygift_seated_users'
const DRAW_AT_KEY = 'luckygift_draw_at'
const DRAW_RESULT_KEY = 'luckygift_draw_result'

const DEFAULT_DRAW_MS = 10 * 24 * 60 * 60 * 1000

function readJSON<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback } catch { return fallback }
}

export async function fetchSeatedUsers(): Promise<SeatedUser[]> {
  if (!isSupabaseConfigured) return readJSON<SeatedUser[]>(SEATS_KEY, [])
  const sb = getSupabase()
  const { data, error } = await sb.from('lg_seats').select('seat,name,photo,phone').order('seat', { ascending: true })
  if (error) throw error
  return (data || []).map((r: any) => ({ seat: r.seat, name: r.name, photo: r.photo ?? null, phone: r.phone ?? null }))
}

export async function saveSeatedUser(user: SeatedUser): Promise<void> {
  if (!isSupabaseConfigured) {
    const list = readJSON<SeatedUser[]>(SEATS_KEY, [])
    const next = [...list.filter((u) => u.seat !== user.seat), user]
    localStorage.setItem(SEATS_KEY, JSON.stringify(next))
    return
  }
  const sb = getSupabase()
  const { error } = await sb.from('lg_seats').upsert({ seat: user.seat, name: user.name, photo: user.photo, phone: user.phone ?? null })
  if (error) throw error
}

export async function removeSeatedUser(seat: number, name: string): Promise<void> {
  if (!isSupabaseConfigured) {
    const list = readJSON<SeatedUser[]>(SEATS_KEY, [])
    const next = list.filter((u) => !(u.seat === seat && u.name === name))
    localStorage.setItem(SEATS_KEY, JSON.stringify(next))
    return
  }
  const sb = getSupabase()
  const { error } = await sb.from('lg_seats').delete().eq('seat', seat).eq('name', name)
  if (error) throw error
}

export async function clearSeatedUsers(): Promise<void> {
  if (!isSupabaseConfigured) { localStorage.removeItem(SEATS_KEY); return }
  const sb = getSupabase()
  const { error } = await sb.from('lg_seats').delete().gte('seat', 0)
  if (error) throw error
}

export async function fetchDrawState(): Promise<{ drawAt: string | null; result: DrawResult | null }> {
  if (!isSupabaseConfigured) {
    const result = readJSON<DrawResult | null>(DRAW_RESULT_KEY, null)
    return { drawAt: localStorage.getItem(DRAW_AT_KEY), result }
  }
  const sb = getSupabase()
  const { data, error } = await sb.from('lg_draw').select('*').eq('id', 1).maybeSingle()
  if (error) throw error
  if (!data) return { drawAt: null, result: null }
  const result = data.winner_name ? {
    winnerSeat: data.winner_seat,
    winnerName: data.winner_name,
    giftNumber: data.gift_number,
    drawnAt: data.drawn_at,
  } as DrawResult : null
  return { drawAt: data.draw_at ?? null, result }
}

export async function ensureDrawAt(): Promise<string> {
  if (!isSupabaseConfigured) {
    const existing = localStorage.getItem(DRAW_AT_KEY)
    if (existing) return existing
    const created = new Date(Date.now() + DEFAULT_DRAW_MS).toISOString()
    localStorage.setItem(DRAW_AT_KEY, created)
    return created
  }
  const sb = getSupabase()
  const { data } = await sb.from('lg_draw').select('draw_at').eq('id', 1).maybeSingle()
  if (data?.draw_at) return data.draw_at
  const created = new Date(Date.now() + DEFAULT_DRAW_MS).toISOString()
  await sb.from('lg_draw').upsert({ id: 1, draw_at: created })
  return created
}

export async function saveDrawResult(result: DrawResult): Promise<void> {
  if (!isSupabaseConfigured) { localStorage.setItem(DRAW_RESULT_KEY, JSON.stringify(result)); return }
  const sb = getSupabase()
  const { error } = await sb.from('lg_draw').upsert({
    id: 1,
    draw_at: new Date(Date.now() - 5000).toISOString(),
    winner_seat: result.winnerSeat,
    winner_name: result.winnerName,
    gift_number: result.giftNumber,
    drawn_at: result.drawnAt,
  })
  if (error) throw error
}

export async function resetDrawTimer(): Promise<string> {
  const created = new Date(Date.now() + DEFAULT_DRAW_MS).toISOString()
  if (!isSupabaseConfigured) { localStorage.setItem(DRAW_AT_KEY, created); return created }
  const sb = getSupabase()
  await sb.from('lg_draw').upsert({ id: 1, draw_at: created, winner_seat: null, winner_name: null, gift_number: null, drawn_at: null })
  return created
}

export async function setDrawTimePast(): Promise<void> {
  const past = new Date(Date.now() - 5000).toISOString()
  if (!isSupabaseConfigured) { localStorage.setItem(DRAW_AT_KEY, past); return }
  const sb = getSupabase()
  await sb.from('lg_draw').upsert({ id: 1, draw_at: past })
}

export async function clearDrawResult(): Promise<void> {
  if (!isSupabaseConfigured) { localStorage.removeItem(DRAW_RESULT_KEY); return }
  const sb = getSupabase()
  await sb.from('lg_draw').upsert({ id: 1, winner_seat: null, winner_name: null, gift_number: null, drawn_at: null })
}
