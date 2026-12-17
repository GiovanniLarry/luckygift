import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, User, ArrowRight, CheckCircle2 } from 'lucide-react'
import { SantaFlyby } from '@/components/SantaFlyby'
import { isSupabaseConfigured } from '@/lib/supabase'
import { fetchSeatedUsers } from '@/lib/sharedStore'

const SEATS_KEY = 'luckygift_seated_users'
const TOTAL_SEATS = 24

function getTakenSeats() {
  try {
    const raw = localStorage.getItem(SEATS_KEY)
    if (!raw) return 0
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? Math.min(parsed.length, TOTAL_SEATS) : 0
  } catch {
    return 0
  }
}

export default function JoinPage() {
  const nav = useNavigate()
  const saved = (() => { try { return JSON.parse(localStorage.getItem('luckygift_user') || 'null') } catch { return null } })()
  const [name, setName] = useState(saved?.name || '')
  const [phone, setPhone] = useState((saved?.phone || '').replace(/^\+237/, ''))
  const [photo, setPhoto] = useState<string | null>(saved?.photo || null)
  const [error, setError] = useState<string | null>(null)
  const [showPopup, setShowPopup] = useState(false)
  const [taken, setTaken] = useState(() => getTakenSeats())

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let alive = true
    const load = async () => {
      try {
        const users = await fetchSeatedUsers()
        if (alive) setTaken(users.length)
      } catch (e) { console.error(e) }
    }
    load()
    const id = setInterval(load, 4000)
    return () => { alive = false; clearInterval(id) }
  }, [])

  const full = taken >= TOTAL_SEATS
  const chance = useMemo(() => {
    const nextCount = taken + 1
    return (100 / nextCount).toFixed(1)
  }, [taken])

  const onPhoto = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const max = 256
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) { setPhoto(String(reader.result)); return }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        try { setPhoto(canvas.toDataURL('image/jpeg', 0.82)) } catch { setPhoto(String(reader.result)) }
      }
      img.onerror = () => setPhoto(String(reader.result))
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const onPhone = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 9)
    setPhone(digits)
  }

  const handleNext = () => {
    setError(null)
    if (full) { setError('All seats are taken. No more users can join.'); return }
    if (name.trim().length < 2) { setError('Please enter your name.'); return }
    if (phone.length !== 9) { setError('Enter a valid 9-digit number.'); return }
    const user = { name: name.trim(), phone: '+237' + phone, photo };
    try { localStorage.setItem('luckygift_user', JSON.stringify(user)); } catch {
      try { localStorage.setItem('luckygift_user', JSON.stringify({ ...user, photo: null })); } catch {}
    }
    try { sessionStorage.setItem('luckygift_join', JSON.stringify(user)); } catch {
      try { sessionStorage.setItem('luckygift_join', JSON.stringify({ ...user, photo: null })); } catch {}
    }
    setShowPopup(true)
    setTimeout(() => {
      nav('/london-eye')
    }, 1800)
  }

  return (
    <>
      <SantaFlyby />
      <div className="container-page relative z-10 flex min-h-screen items-center justify-center py-12">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto relative h-28 w-28 overflow-hidden rounded-full bg-white/10 ring-2 ring-gold-400/40">
            {photo ? (
              <img src={photo} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-white/40">
                <User className="h-12 w-12" />
              </div>
            )}
            <label className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/0 transition hover:bg-black/25">
              <Camera className="h-6 w-6 text-white/85" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
            </label>
          </div>
          <p className="mt-3 text-xs text-white/50">Tap photo to add image</p>

          <div className="mt-8 space-y-4 text-left">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-white/80">Name</label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                maxLength={60}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-gold-400"
              />
            </div>

            <div>
              <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-white/80">Number</label>
              <div className="flex overflow-hidden rounded-xl border border-white/15 bg-white/5 focus-within:border-gold-400">
                <div className="flex items-center gap-2 border-r border-white/10 bg-white/[0.04] px-4 text-sm font-medium text-white">
                  <span>CMR</span>
                  <span>+237</span>
                </div>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => onPhone(e.target.value)}
                  placeholder="6XX XXX XXX"
                  maxLength={9}
                  className="w-full bg-transparent px-4 py-3 text-sm text-white outline-none placeholder:text-white/35"
                />
              </div>
              <p className="mt-1.5 text-xs text-white/45">9 digits only</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-gold-400/20 bg-gold-400/10 px-4 py-3 text-sm text-gold-100">
            {full ? (
              <p>All seats are taken ({taken}/{TOTAL_SEATS}). No more users can join.</p>
            ) : (
              <>
                <p>Your chance to win a gift: <span className="font-semibold text-gold-300">{chance}%</span></p>
                <p className="mt-1 text-xs text-gold-100/70">{taken}/{TOTAL_SEATS} seats taken. More users = lower chance.</p>
              </>
            )}
          </div>

          {error && <p className="mt-4 text-sm text-red-300">{error}</p>}

          <button type="button" onClick={handleNext} disabled={showPopup || full} className="btn-primary mt-6 w-full">
            Next <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {showPopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
            <div className="w-full max-w-sm rounded-3xl border border-gold-400/20 bg-[#10211a] p-8 text-center shadow-glow">
              <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-900/50 text-gold-300 ring-1 ring-gold-400/30">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-bold text-white">Join successful</h2>
              <p className="mt-2 text-sm leading-7 text-white/70">You will be redirected...</p>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
