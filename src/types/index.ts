export type GiveawayStatus = 'draft' | 'active' | 'closed' | 'drawn' | 'archived'
export type EventType = 'christmas' | 'new_year' | 'birthday' | 'special' | 'custom'
export type ThemeName = 'christmas' | 'new_year'

export interface Profile {
  id: string
  full_name: string
  email: string | null
  phone: string | null
  avatar_url: string | null
  created_at: string
}

export interface Giveaway {
  id: string
  organizer_id: string
  title: string
  slug: string
  description: string
  event_type: EventType
  cover_image: string | null
  theme: ThemeName
  start_at: string
  end_at: string
  max_participants: number | null
  status: GiveawayStatus
  organizer_name: string
  min_age: number | null
  rules: string | null
  created_at: string
}

export interface Gift {
  id: string
  giveaway_id: string
  name: string
  description: string | null
  image_url: string | null
  quantity: number
  remaining_quantity: number
  estimated_value: string | null
  created_at: string
}

export interface Participant {
  id: string
  giveaway_id: string
  full_name: string
  phone: string
  email: string | null
  created_at: string
}

export interface PublicParticipant {
  id: string
  giveaway_id: string
  display_name: string
  created_at: string
}

export interface Draw {
  id: string
  giveaway_id: string
  status: 'pending' | 'completed'
  started_at: string
  completed_at: string | null
  audit_data: Record<string, unknown> | null
}

export interface Winner {
  id: string
  giveaway_id: string
  participant_id: string
  gift_id: string
  draw_id: string
  created_at: string
  participant?: Pick<Participant, 'id' | 'full_name'>
  gift?: Pick<Gift, 'id' | 'name' | 'image_url'>
}

export interface GiveawayWithMeta extends Giveaway {
  participants_count?: number
  gifts_count?: number
  winners_count?: number
}
