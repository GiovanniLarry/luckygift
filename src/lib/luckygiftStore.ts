import { getSupabase, isSupabaseConfigured } from './supabase'

export type SeatUser = { name: string; phone?: string | null; photo: string | null; seat: number }
export type DrawResult = { winnerSeat: number; winnerName: string; giftNumber: number; drawnAt: string }
export type SharedState = { draw_at: string | null; result: DrawResult | null }

const SEATS_KEY = 'luckygift_seated_users'
const DRAW_AT_KEY = 'luckygift_draw_at'
const DRAW_RESULT_KEY = 'luckygift_draw_result'

function lsGetSeats(): SeatUser[] {
  try { const raw = localStorage.getItem(SEATS_KEY); return raw ? JSON.parse(raw) : [] } catch { return [] }
}
function lsSaveSeats(users: SeatUser[]) { localStorage.setItem(SEATS_KEY, JSON.stringify(users)) }
function lsGetState(): SharedState {
  try {
    return {
      draw_at: localStorage.getItem(DRAW_AT_KEY),
      result: localStorage.getItem(DRAW_RESULT_KEY) ? JSON.parse(localStorage.getItem(DRAW_RESULT_KEY) as string) : null,
    }
  } catch { return { draw_at: null, result: null } }
}
function lsSaveState(state: Partial<SharedState>) {
  if (state.draw_at !== undefined) {
    if (state.draw_at) localStorage.setItem(DRAW_AT_KEY, state.draw_at)
    else localStorage.removeItem(DRAW_AT_KEY)
  }
  if (state.result !== undefined) {
    if (state.result) localStorage.setItem(DRAW_RESULT_KEY, JSON.stringify(state.result))
    else localStorage.removeItem(DRAW_RESULT_KEY)
  }
}

export async function fetchSeats(): Promise<SeatUser[]> {
  if (!isSupabaseConfigured) return lsGetSeats()
  const sb = getSupabase()
  const { data, error } = await sb.from('luckygift_seats').select('name,phone,photo,seat').order('seat', { ascending: true })
  if (error) { console.warn('fetchSeats error', error.message); return lsGetSeats() }
  return (data || []).map((r: any) => ({ name: r.name, phone: r.phone ?? null, photo: r.photo ?? null, seat: r.seat }))
}

export async function takeSeat(user: SeatUser): Promise<{ ok: boolean; seats: SeatUser[]; reason?: string }> {
  if (!isSupabaseConfigured) {
    const seats = lsGetSeats()
    if (seats.some((s) => s.seat === user.seat)) return { ok: false, seats, reason: 'Seat taken' }
    const next = [...seats.filter((s) => s.name !== user.name), user]
    lsSaveSeats(next)
    return { ok: true, seats: next }
  }
  const sb = getSupabase()
  // remove any previous seat by same name/phone to avoid duplicates
  if (user.phone) await sb.from('luckygift_seats').delete().eq('phone', user.phone)
  else await sb.from('luckygift_seats').delete().eq('name', user.name)
  const { error } = await sb.from('luckygift_seats').insert({ name: user.name, phone: user.phone ?? null, photo: user.photo ?? null, seat: user.seat })
  if (error) {
    const seats = await fetchSeats()
    return { ok: false, seats, reason: error.message.includes('duplicate') ? 'Seat taken' : error.message }
  }
  return { ok: true, seats: await fetchSeats() }
}

export async function leaveSeat(user: { name: string; phone?: string | null; seat: number }): Promise<SeatUser[]> {
  if (!isSupabaseConfigured) {
    const next = lsGetSeats().filter((s) => !(s.seat === user.seat && s.name === user.name))
    lsSaveSeats(next)
    return next
  }
  const sb = getSupabase()
  let q = sb.from('luckygift_seats').delete().eq('seat', user.seat)
  if (user.phone) q = q.eq('phone', user.phone)
  else q = q.eq('name', user.name)
  await q
  return fetchSeats()
}

export async function fetchState(): Promise<SharedState> {
  if (!isSupabaseConfigured) return lsGetState()
  const sb = getSupabase()
  const { data, error } = await sb.from('luckygift_state').select('draw_at,result').eq('id', 'main').maybeSingle()
  if (error || !data) return lsGetState()
  return { draw_at: data.draw_at ?? null, result: (data.result as DrawResult) ?? null }
}

export async function saveSharedState(patch: Partial<SharedState>): Promise<void> {
  if (!isSupabaseConfigured) { lsSaveState(patch); return }
  const sb = getSupabase()
  const payload: any = { id: 'main', updated_at: new Date().toISOString() }
  if (patch.draw_at !== undefined) payload.draw_at = patch.draw_at
  if (patch.result !== undefined) payload.result = patch.result
  await sb.from('luckygift_state').upsert(payload, { onConflict: 'id' })
}

export function subscribeSeats(onChange: (seats: SeatUser[]) => void): () => void {
  if (!isSupabaseConfigured) return () => {}
  const sb = getSupabase()
  const channel = sb.channel('luckygift-seats')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'luckygift_seats' }, async () => {
      onChange(await fetchSeats())
    })
    .subscribe()
  return () => { sb.removeChannel(channel) }
}

export function subscribeState(onChange: (state: SharedState) => void): () => void {
  if (!isSupabaseConfigured) return () => {}
  const sb = getSupabase()
  const channel = sb.channel('luckygift-state')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'luckygift_state' }, async () => {
      onChange(await fetchState())
    })
    .subscribe()
  return () => { sb.removeChannel(channel) }
}

export function isShared() { return isSupabaseConfigured }
