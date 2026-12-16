import type { Draw, Gift, Giveaway, Participant, Profile, Winner } from '@/types'
import { normalizePhone, pickSecureIndex, randomId, slugify } from './utils'

/**
 * DEMO MODE store.
 * Used only when Supabase env vars are missing so the app remains fully usable locally.
 * Data is stored in localStorage on this browser only and is NOT synced remotely.
 */
const KEY = 'luckygift_demo_v1'

type Db = {
  users: Array<Profile & { password: string }>
  sessionUserId: string | null
  giveaways: Giveaway[]
  gifts: Gift[]
  participants: Participant[]
  draws: Draw[]
  winners: Winner[]
}

function empty(): Db {
  return { users: [], sessionUserId: null, giveaways: [], gifts: [], participants: [], draws: [], winners: [] }
}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return empty()
    return { ...empty(), ...JSON.parse(raw) } as Db
  } catch {
    return empty()
  }
}

function save(db: Db) {
  localStorage.setItem(KEY, JSON.stringify(db))
}

function now() { return new Date().toISOString() }

export const demo = {
  getDb: load,
  reset() { localStorage.removeItem(KEY) },

  // Auth
  getSessionUser(): Profile | null {
    const db = load()
    if (!db.sessionUserId) return null
    const u = db.users.find((x) => x.id === db.sessionUserId)
    if (!u) return null
    const { password: _p, ...profile } = u
    return profile
  },
  signUp(fullName: string, email: string, password: string, phone?: string): { user: Profile; error?: string } {
    const db = load()
    const exists = db.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
    if (exists) return { user: exists, error: 'An account with this email already exists.' }
    const profile: Profile & { password: string } = {
      id: randomId('usr'),
      full_name: fullName,
      email,
      phone: phone || null,
      avatar_url: null,
      created_at: now(),
      password,
    }
    db.users.push(profile)
    db.sessionUserId = profile.id
    save(db)
    const { password: _p, ...p } = profile
    return { user: p }
  },
  signIn(email: string, password: string): { user: Profile | null; error?: string } {
    const db = load()
    const u = db.users.find((x) => x.email?.toLowerCase() === email.toLowerCase())
    if (!u || u.password !== password) return { user: null, error: 'Invalid email or password.' }
    db.sessionUserId = u.id
    save(db)
    const { password: _p, ...p } = u
    return { user: p }
  },
  signOut() {
    const db = load(); db.sessionUserId = null; save(db)
  },
  updateProfile(id: string, patch: Partial<Profile>) {
    const db = load()
    const u = db.users.find((x) => x.id === id)
    if (!u) return null
    Object.assign(u, patch)
    save(db)
    const { password: _p, ...p } = u
    return p
  },

  // Giveaways
  listMyGiveaways(organizerId: string): Giveaway[] {
    const db = load()
    return db.giveaways.filter((g) => g.organizer_id === organizerId).sort((a,b)=>b.created_at.localeCompare(a.created_at))
  },
  getGiveawayById(id: string): Giveaway | undefined {
    return load().giveaways.find((g) => g.id === id)
  },
  getGiveawayBySlug(slug: string): Giveaway | undefined {
    return load().giveaways.find((g) => g.slug === slug)
  },
  createGiveaway(data: Omit<Giveaway, 'id' | 'created_at' | 'slug' | 'status'> & { slug?: string; status?: Giveaway['status'] }): Giveaway {
    const db = load()
    let slug = slugify(data.slug || data.title) || `giveaway-${Date.now().toString(36)}`
    const base = slug
    let n = 2
    while (db.giveaways.some((g) => g.slug === slug)) { slug = `${base}-${n++}` }
    const g: Giveaway = {
      ...data,
      id: randomId('gav'),
      slug,
      status: data.status || 'active',
      created_at: now(),
    }
    db.giveaways.push(g)
    save(db)
    return g
  },
  updateGiveaway(id: string, patch: Partial<Giveaway>) {
    const db = load()
    const g = db.giveaways.find((x) => x.id === id)
    if (!g) return null
    Object.assign(g, patch)
    save(db)
    return g
  },
  deleteGiveaway(id: string) {
    const db = load()
    db.giveaways = db.giveaways.filter((g) => g.id !== id)
    db.gifts = db.gifts.filter((g) => g.giveaway_id !== id)
    db.participants = db.participants.filter((p) => p.giveaway_id !== id)
    db.winners = db.winners.filter((w) => w.giveaway_id !== id)
    db.draws = db.draws.filter((d) => d.giveaway_id !== id)
    save(db)
  },

  // Gifts
  listGifts(giveawayId: string): Gift[] {
    return load().gifts.filter((g) => g.giveaway_id === giveawayId).sort((a,b)=>a.created_at.localeCompare(b.created_at))
  },
  addGift(gift: Omit<Gift, 'id' | 'created_at' | 'remaining_quantity'> & { remaining_quantity?: number }): Gift {
    const db = load()
    const g: Gift = { ...gift, id: randomId('gift'), remaining_quantity: gift.remaining_quantity ?? gift.quantity, created_at: now() }
    db.gifts.push(g); save(db); return g
  },
  updateGift(id: string, patch: Partial<Gift>) {
    const db = load()
    const g = db.gifts.find((x) => x.id === id)
    if (!g) return null
    Object.assign(g, patch); save(db); return g
  },
  deleteGift(id: string) {
    const db = load(); db.gifts = db.gifts.filter((g) => g.id !== id); save(db)
  },

  // Participants
  listParticipants(giveawayId: string): Participant[] {
    return load().participants.filter((p) => p.giveaway_id === giveawayId).sort((a,b)=>a.created_at.localeCompare(b.created_at))
  },
  registerParticipant(input: { giveaway_id: string; full_name: string; phone: string; email?: string | null }): { participant?: Participant; error?: string } {
    const db = load()
    const g = db.giveaways.find((x) => x.id === input.giveaway_id)
    if (!g) return { error: 'Giveaway not found.' }
    if (g.status !== 'active') return { error: 'This giveaway is not accepting registrations.' }
    if (new Date(g.end_at).getTime() <= Date.now()) return { error: 'Registration is closed for this giveaway.' }
    const count = db.participants.filter((p) => p.giveaway_id === g.id).length
    if (g.max_participants && count >= g.max_participants) return { error: 'This giveaway is full.' }
    const norm = normalizePhone(input.phone)
    const dup = db.participants.find((p) => p.giveaway_id === g.id && normalizePhone(p.phone) === norm)
    if (dup) return { error: 'This phone number is already registered for this giveaway.' }
    const p: Participant = {
      id: randomId('prt'),
      giveaway_id: g.id,
      full_name: input.full_name.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || null,
      created_at: now(),
    }
    db.participants.push(p); save(db); return { participant: p }
  },

  // Draw
  getDraw(giveawayId: string): Draw | undefined {
    return load().draws.find((d) => d.giveaway_id === giveawayId)
  },
  listWinners(giveawayId: string): (Winner & { participant?: Participant; gift?: Gift })[] {
    const db = load()
    return db.winners.filter((w) => w.giveaway_id === giveawayId).map((w) => ({
      ...w,
      participant: db.participants.find((p) => p.id === w.participant_id),
      gift: db.gifts.find((g) => g.id === w.gift_id),
    }))
  },

  /**
   * Performs a full atomic draw in demo mode.
   * Uses crypto.getRandomValues via pickSecureIndex (no Math.random).
   * Idempotent: if a draw already completed, returns existing winners.
   */
  performDraw(giveawayId: string): { winners: (Winner & { participant?: Participant; gift?: Gift })[]; error?: string } {
    const db = load()
    const g = db.giveaways.find((x) => x.id === giveawayId)
    if (!g) return { winners: [], error: 'Giveaway not found.' }
    const existing = db.winners.filter((w) => w.giveaway_id === giveawayId)
    if (existing.length > 0 || g.status === 'drawn') {
      return { winners: this.listWinners(giveawayId) }
    }
    const participants = db.participants.filter((p) => p.giveaway_id === giveawayId)
    // build gift slots (one per remaining unit)
    const gifts = db.gifts.filter((x) => x.giveaway_id === giveawayId)
    const slots: Gift[] = []
    for (const gift of gifts) {
      const q = Math.max(0, gift.remaining_quantity ?? gift.quantity)
      for (let i = 0; i < q; i++) slots.push(gift)
    }
    if (participants.length === 0) return { winners: [], error: 'No participants registered.' }
    if (slots.length === 0) return { winners: [], error: 'No gifts available to award.' }

    // shuffle participants indices using secure Fisher-Yates
    const pool = [...participants]
    for (let i = pool.length - 1; i > 0; i--) {
      const j = pickSecureIndex(i + 1)
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    // shuffle slots too for random gift assignment order
    for (let i = slots.length - 1; i > 0; i--) {
      const j = pickSecureIndex(i + 1)
      ;[slots[i], slots[j]] = [slots[j], slots[i]]
    }

    const draw: Draw = { id: randomId('draw'), giveaway_id: giveawayId, status: 'completed', started_at: now(), completed_at: now(), audit_data: { mode: 'demo', participants: pool.length, slots: slots.length } }
    db.draws.push(draw)
    const count = Math.min(pool.length, slots.length)
    for (let i = 0; i < count; i++) {
      const participant = pool[i]
      const gift = slots[i]
      const w: Winner = { id: randomId('win'), giveaway_id: giveawayId, participant_id: participant.id, gift_id: gift.id, draw_id: draw.id, created_at: now() }
      db.winners.push(w)
      const giftRec = db.gifts.find((x) => x.id === gift.id)
      if (giftRec) giftRec.remaining_quantity = Math.max(0, (giftRec.remaining_quantity ?? giftRec.quantity) - 1)
    }
    g.status = 'drawn'
    save(db)
    return { winners: this.listWinners(giveawayId) }
  },

  // helpers
  countParticipants(giveawayId: string): number {
    return load().participants.filter((p) => p.giveaway_id === giveawayId).length
  },
}
