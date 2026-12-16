import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { Profile } from '@/types'
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase'
import { demo } from '@/lib/demoStore'

type AuthState = {
  user: Profile | null
  loading: boolean
  isConfigured: boolean
  signUp: (fullName: string, email: string, password: string, phone?: string) => Promise<{ error?: string }>
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error?: string }>
  updatePassword: (password: string) => Promise<{ error?: string }>
  refreshProfile: () => Promise<void>
}

const Ctx = createContext<AuthState | undefined>(undefined)

async function fetchProfile(userId: string, fallbackEmail?: string | null): Promise<Profile | null> {
  const sb = getSupabase()
  const { data, error } = await sb.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) {
    console.warn('profile fetch error', error.message)
  }
  if (data) return data as Profile
  // Fallback minimal profile (e.g. before trigger runs in some setups)
  return {
    id: userId,
    full_name: fallbackEmail?.split('@')[0] || 'User',
    email: fallbackEmail || null,
    phone: null,
    avatar_url: null,
    created_at: new Date().toISOString(),
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    async function init() {
      try {
        if (!isSupabaseConfigured) {
          const u = demo.getSessionUser()
          if (mounted) setUser(u)
          return
        }
        const sb = getSupabase()
        const { data } = await sb.auth.getSession()
        const session = data.session
        if (session?.user) {
          const profile = await fetchProfile(session.user.id, session.user.email)
          if (mounted) setUser(profile)
        } else {
          if (mounted) setUser(null)
        }
        const { data: sub } = sb.auth.onAuthStateChange(async (_event, sess) => {
          if (!mounted) return
          if (sess?.user) {
            const profile = await fetchProfile(sess.user.id, sess.user.email)
            if (mounted) setUser(profile)
          } else {
            if (mounted) setUser(null)
          }
        })
        return () => { sub.subscription.unsubscribe() }
      } finally {
        if (mounted) setLoading(false)
      }
    }
    const maybeUnsub = init()
    return () => { mounted = false; void maybeUnsub }
  }, [])

  const value = useMemo<AuthState>(() => ({
    user,
    loading,
    isConfigured: isSupabaseConfigured,
    async signUp(fullName, email, password, phone) {
      if (!isSupabaseConfigured) {
        const { error } = demo.signUp(fullName, email, password, phone)
        if (error) return { error }
        setUser(demo.getSessionUser())
        return {}
      }
      const sb = getSupabase()
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, phone: phone || null },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })
      if (error) return { error: error.message }
      // If email confirmation is on, session may be null.
      if (data.user && data.session) {
        const profile = await fetchProfile(data.user.id, data.user.email)
        setUser(profile)
      }
      return {}
    },
    async signIn(email, password) {
      if (!isSupabaseConfigured) {
        const { user: u, error } = demo.signIn(email, password)
        if (error) return { error }
        setUser(u)
        return {}
      }
      const sb = getSupabase()
      const { error } = await sb.auth.signInWithPassword({ email, password })
      if (error) return { error: error.message }
      return {}
    },
    async signOut() {
      if (!isSupabaseConfigured) { demo.signOut(); setUser(null); return }
      await getSupabase().auth.signOut()
      setUser(null)
    },
    async resetPassword(email) {
      if (!isSupabaseConfigured) {
        return { error: 'Demo mode: password reset emails are not sent. Create a new demo account or edit localStorage.' }
      }
      const { error } = await getSupabase().auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` })
      if (error) return { error: error.message }
      return {}
    },
    async updatePassword(password) {
      if (!isSupabaseConfigured) return { error: 'Demo mode: not applicable.' }
      const { error } = await getSupabase().auth.updateUser({ password })
      if (error) return { error: error.message }
      return {}
    },
    async refreshProfile() {
      if (!isSupabaseConfigured) { setUser(demo.getSessionUser()); return }
      const sb = getSupabase()
      const { data } = await sb.auth.getUser()
      if (data.user) setUser(await fetchProfile(data.user.id, data.user.email))
    },
  }), [user, loading])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
