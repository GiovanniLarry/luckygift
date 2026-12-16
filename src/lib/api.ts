import { getSupabase, isSupabaseConfigured } from './supabase'
import { demo } from './demoStore'
import type { Gift, Giveaway, Participant, Winner } from '@/types'
import { normalizePhone, slugify, randomId } from './utils'

export type CreateGiveawayInput = {
  organizer_id: string
  organizer_name: string
  title: string
  description: string
  event_type: Giveaway['event_type']
  cover_image: string | null
  theme: Giveaway['theme']
  start_at: string
  end_at: string
  max_participants: number | null
  min_age: number | null
  rules: string | null
}

export async function listMyGiveaways(organizerId: string): Promise<Giveaway[]> {
  if (!isSupabaseConfigured) return demo.listMyGiveaways(organizerId)
  const sb = getSupabase()
  const { data, error } = await sb
    .from('giveaways')
    .select('*')
    .eq('organizer_id', organizerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []) as Giveaway[]
}

export async function getGiveawayById(id: string): Promise<Giveaway | null> {
  if (!isSupabaseConfigured) return demo.getGiveawayById(id) || null
  const sb = getSupabase()
  const { data, error } = await sb.from('giveaways').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return (data as Giveaway) || null
}

export async function getGiveawayBySlug(slug: string): Promise<Giveaway | null> {
  if (!isSupabaseConfigured) return demo.getGiveawayBySlug(slug) || null
  const sb = getSupabase()
  const { data, error } = await sb.from('giveaways').select('*').eq('slug', slug).maybeSingle()
  if (error) throw error
  return (data as Giveaway) || null
}

export async function createGiveaway(input: CreateGiveawayInput): Promise<Giveaway> {
  if (!isSupabaseConfigured) {
    return demo.createGiveaway({ ...input, status: 'active' })
  }
  const sb = getSupabase()
  const base = slugify(input.title) || `giveaway-${Date.now().toString(36)}`
  // Try insert; on slug conflict retry with suffix.
  let slug = base
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await sb.from('giveaways').insert({
      ...input,
      slug,
      status: 'active',
    }).select('*').single()
    if (!error) return data as Giveaway
    if (error.code === '23505') { slug = `${base}-${Math.random().toString(36).slice(2, 6)}`; continue }
    throw error
  }
  throw new Error('Could not generate a unique giveaway link. Please try a different title.')
}

export async function updateGiveaway(id: string, patch: Partial<Giveaway>): Promise<Giveaway> {
  if (!isSupabaseConfigured) {
    const g = demo.updateGiveaway(id, patch)
    if (!g) throw new Error('Giveaway not found')
    return g
  }
  const sb = getSupabase()
  const { data, error } = await sb.from('giveaways').update(patch).eq('id', id).select('*').single()
  if (error) throw error
  return data as Giveaway
}

export async function deleteGiveaway(id: string): Promise<void> {
  if (!isSupabaseConfigured) { demo.deleteGiveaway(id); return }
  const sb = getSupabase()
  const { error } = await sb.from('giveaways').delete().eq('id', id)
  if (error) throw error
}

export async function listGifts(giveawayId: string): Promise<Gift[]> {
  if (!isSupabaseConfigured) return demo.listGifts(giveawayId)
  const sb = getSupabase()
  const { data, error } = await sb.from('gifts').select('*').eq('giveaway_id', giveawayId).order('created_at', { ascending: true })
  if (error) throw error
  return (data || []) as Gift[]
}

export async function addGift(gift: Omit<Gift, 'id' | 'created_at' | 'remaining_quantity'> & { remaining_quantity?: number }): Promise<Gift> {
  if (!isSupabaseConfigured) return demo.addGift(gift)
  const sb = getSupabase()
  const { data, error } = await sb.from('gifts').insert({
    ...gift,
    remaining_quantity: gift.remaining_quantity ?? gift.quantity,
  }).select('*').single()
  if (error) throw error
  return data as Gift
}

export async function updateGift(id: string, patch: Partial<Gift>): Promise<Gift> {
  if (!isSupabaseConfigured) {
    const g = demo.updateGift(id, patch); if (!g) throw new Error('Gift not found'); return g
  }
  const sb = getSupabase()
  const { data, error } = await sb.from('gifts').update(patch).eq('id', id).select('*').single()
  if (error) throw error
  return data as Gift
}

export async function deleteGift(id: string): Promise<void> {
  if (!isSupabaseConfigured) { demo.deleteGift(id); return }
  const sb = getSupabase()
  const { error } = await sb.from('gifts').delete().eq('id', id)
  if (error) throw error
}

export async function listParticipants(giveawayId: string): Promise<Participant[]> {
  if (!isSupabaseConfigured) return demo.listParticipants(giveawayId)
  const sb = getSupabase()
  const { data, error } = await sb.from('participants').select('*').eq('giveaway_id', giveawayId).order('created_at', { ascending: true })
  if (error) throw error
  return (data || []) as Participant[]
}

export async function countParticipants(giveawayId: string): Promise<number> {
  if (!isSupabaseConfigured) return demo.countParticipants(giveawayId)
  const sb = getSupabase()
  const { data, error } = await sb.rpc('get_participant_count', { p_giveaway_id: giveawayId })
  if (error) throw error
  return typeof data === 'number' ? data : Number(data || 0)
}

export async function registerParticipant(input: { giveaway_id: string; full_name: string; phone: string; email?: string | null }): Promise<{ participant?: Participant; error?: string }> {
  if (!isSupabaseConfigured) return demo.registerParticipant(input)
  const sb = getSupabase()
  // Use a secure RPC that validates deadline/status/duplicates server-side.
  const { data, error } = await sb.rpc('register_participant', {
    p_giveaway_id: input.giveaway_id,
    p_full_name: input.full_name.trim(),
    p_phone: input.phone.trim(),
    p_email: input.email?.trim() || null,
  })
  if (error) {
    // Map common errors to friendly messages
    const msg = error.message || 'Registration failed.'
    if (msg.toLowerCase().includes('duplicate') || msg.includes('already registered')) return { error: 'This phone number is already registered for this giveaway.' }
    if (msg.toLowerCase().includes('closed')) return { error: 'Registration is closed for this giveaway.' }
    if (msg.toLowerCase().includes('full')) return { error: 'This giveaway is full.' }
    return { error: msg }
  }
  // RPC returns the participant row (or array depending on definition)
  const row = Array.isArray(data) ? data[0] : data
  return { participant: row as Participant }
}

export async function listWinners(giveawayId: string): Promise<Winner[]> {
  if (!isSupabaseConfigured) return demo.listWinners(giveawayId) as unknown as Winner[]
  const sb = getSupabase()
  // Use the safe public view (exposes winner name + gift name, no PII)
  const { data, error } = await sb
    .from('winners_public')
    .select('*')
    .eq('giveaway_id', giveawayId)
    .order('created_at', { ascending: true })
  if (error) throw error
  // Map to the Winner shape the UI expects
  return (data || []).map((r: any) => ({
    id: r.id,
    giveaway_id: r.giveaway_id,
    participant_id: '',
    gift_id: r.gift_id,
    draw_id: r.draw_id,
    created_at: r.created_at,
    participant: { id: '', full_name: r.winner_name },
    gift: { id: r.gift_id, name: r.gift_name, image_url: r.gift_image_url },
  })) as unknown as Winner[]
}

export async function performDraw(giveawayId: string): Promise<{ winners: Winner[]; error?: string }> {
  if (!isSupabaseConfigured) {
    const res = demo.performDraw(giveawayId)
    return { winners: res.winners as unknown as Winner[], error: res.error }
  }
  const sb = getSupabase()
  const { data, error } = await sb.rpc('perform_draw', { p_giveaway_id: giveawayId })
  if (error) return { winners: [], error: error.message }
  // After RPC, fetch winners with joined data
  const winners = await listWinners(giveawayId)
  return { winners }
}

export async function closeExpiredGiveawayIfNeeded(g: Giveaway): Promise<Giveaway> {
  if (g.status === 'active' && new Date(g.end_at).getTime() <= Date.now()) {
    try {
      const updated = await updateGiveaway(g.id, { status: 'closed' })
      return updated
    } catch {
      return { ...g, status: 'closed' }
    }
  }
  return g
}

export function buildShareMessage(title: string, url: string) {
  return `🎁 You're invited to my LuckyGift giveaway: "${title}"!\n\nRegister here for a chance to win:\n${url}\n\nGood luck!`
}

export function buildWinnerShareMessage(winnerName: string, giftName: string, title: string, url: string) {
  return `🎉 We have a winner for "${title}"!\n\nCongratulations ${winnerName} — you won: ${giftName}!\n\nThank you to everyone who participated. See the results: ${url}`
}

export function whatsappShareUrl(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`
}

