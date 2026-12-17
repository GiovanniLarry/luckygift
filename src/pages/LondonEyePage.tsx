import { useEffect, useMemo, useRef, useState } from 'react'
import { SantaFlyby } from '@/components/SantaFlyby'
import { motion } from 'framer-motion'
import { fetchSeatedUsers, saveSeatedUser as sbSaveSeat, removeSeatedUser as sbRemoveSeat, fetchDrawState, ensureDrawAt as sbEnsureDrawAt, saveDrawResult as sbSaveResult } from '@/lib/sharedStore'

type JoinData = { name: string; photo: string | null }
type SeatedUser = { name: string; photo: string | null; seat: number }
type DrawResult = { winnerSeat: number; winnerName: string; giftNumber: number; drawnAt: string }

const SEATS_KEY = 'luckygift_seated_users'
const DRAW_AT_KEY = 'luckygift_draw_at'
const DRAW_RESULT_KEY = 'luckygift_draw_result'
const TOTAL_CAPSULES = 24
const TEN_DAYS_MS = 10 * 24 * 60 * 60 * 1000

function getJoinData(): JoinData {
  try {
    const raw = localStorage.getItem('luckygift_user') || sessionStorage.getItem('luckygift_join')
    if (!raw) return { name: 'You', photo: null }
    const parsed = JSON.parse(raw)
    return {
      name: typeof parsed?.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'You',
      photo: typeof parsed?.photo === 'string' ? parsed.photo : null,
    }
  } catch {
    return { name: 'You', photo: null }
  }
}

function loadSeated(): SeatedUser[] {
  try {
    const raw = localStorage.getItem(SEATS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x) => x && typeof x.name === 'string' && Number.isInteger(x.seat)).slice(0, TOTAL_CAPSULES)
  } catch {
    return []
  }
}

function saveSeated(users: SeatedUser[]) {
  localStorage.setItem(SEATS_KEY, JSON.stringify(users.slice(0, TOTAL_CAPSULES)))
}

function pickSeat(used: number[]) {
  const free = Array.from({ length: TOTAL_CAPSULES }, (_, i) => i).filter((i) => !used.includes(i))
  if (free.length === 0) return used.length % TOTAL_CAPSULES
  return free[Math.floor(Math.random() * free.length)]
}

function secureIndex(max: number) {
  if (max <= 0) return 0
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / max) * max
  while (true) {
    crypto.getRandomValues(buf)
    if (buf[0] < limit) return buf[0] % max
  }
}

function getOrCreateDrawAt() {
  const existing = localStorage.getItem(DRAW_AT_KEY)
  if (existing) {
    const t = new Date(existing).getTime()
    if (!Number.isNaN(t)) return existing
  }
  const d = new Date(Date.now() + TEN_DAYS_MS).toISOString()
  localStorage.setItem(DRAW_AT_KEY, d)
  return d
}

function loadResult(): DrawResult | null {
  try {
    const raw = localStorage.getItem(DRAW_RESULT_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch { return null }
}

function saveResult(r: DrawResult) {
  localStorage.setItem(DRAW_RESULT_KEY, JSON.stringify(r))
  sbSaveResult(r).catch(console.error)
}

function timeLeftParts(targetIso: string) {
  const total = Math.max(0, new Date(targetIso).getTime() - Date.now())
  const seconds = Math.floor((total / 1000) % 60)
  const minutes = Math.floor((total / 1000 / 60) % 60)
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24)
  const days = Math.floor(total / (1000 * 60 * 60 * 24))
  return { total, days, hours, minutes, seconds }
}

function Bird({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 32" className={className} fill="none" aria-hidden="true">
      <path d="M2 18C10 10 18 8 30 16C42 8 52 10 62 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 16L30 10L36 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function FlyingBirds() {
  const birds = [
    { top: '12%', size: 'w-10 sm:w-14', duration: 18, delay: 0, dir: 'ltr' as const, opacity: 0.7 },
    { top: '18%', size: 'w-7 sm:w-10', duration: 24, delay: 4, dir: 'ltr' as const, opacity: 0.45 },
    { top: '24%', size: 'w-8 sm:w-12', duration: 20, delay: 9, dir: 'rtl' as const, opacity: 0.6 },
    { top: '15%', size: 'w-6 sm:w-9', duration: 28, delay: 13, dir: 'rtl' as const, opacity: 0.4 },
    { top: '28%', size: 'w-9 sm:w-12', duration: 22, delay: 7, dir: 'ltr' as const, opacity: 0.5 },
  ]
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {birds.map((b, i) => (
        <motion.div
          key={i}
          className={`absolute ${b.size} text-white/80`}
          style={{ top: b.top, opacity: b.opacity }}
          initial={{ x: b.dir === 'ltr' ? '-10vw' : '110vw' }}
          animate={{ x: b.dir === 'ltr' ? '110vw' : '-10vw', y: [0, -8, 0, 6, 0] }}
          transition={{
            x: { duration: b.duration, repeat: Infinity, ease: 'linear', delay: b.delay },
            y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: b.delay },
          }}
        >
          <div style={{ transform: b.dir === 'rtl' ? 'scaleX(-1)' : undefined }}>
            <Bird className="h-auto w-full" />
          </div>
        </motion.div>
      ))}
    </div>
  )
}

function Wheel({ seatedUsers, winnerSeat, glowing }: { seatedUsers: SeatedUser[]; winnerSeat: number | null; glowing: boolean }) {
  const spokes = Array.from({ length: 32 })
  const capsules = Array.from({ length: TOTAL_CAPSULES })
  const bySeat = new Map(seatedUsers.map((u) => [u.seat, u]))

  return (
    <svg viewBox="0 0 800 760" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="rimGrad2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f7fafc" />
          <stop offset="100%" stopColor="#98a7b3" />
        </linearGradient>
        <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g>
        <circle cx="400" cy="300" r="255" fill="none" stroke="url(#rimGrad2)" strokeWidth="10" />
        <circle cx="400" cy="300" r="238" fill="none" stroke={glowing ? '#f7d47a' : '#dce5ec'} strokeWidth="4" />
        <circle cx="400" cy="300" r="214" fill="none" stroke={glowing ? '#f0b429' : '#b7c5d0'} strokeWidth="2" />

        {spokes.map((_, i) => {
          const angle = (i * 360) / spokes.length
          const rad = (angle * Math.PI) / 180
          const x1 = 400 + Math.cos(rad) * 42
          const y1 = 300 + Math.sin(rad) * 42
          const x2 = 400 + Math.cos(rad) * 252
          const y2 = 300 + Math.sin(rad) * 252
          return <line key={`spoke-${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={glowing ? '#f7d47a' : '#dbe5ec'} strokeWidth={i % 2 === 0 ? 2 : 1.2} opacity={glowing ? 0.95 : 0.9} />
        })}

        <circle cx="400" cy="300" r="42" fill="none" stroke="#eef4f8" strokeWidth="5" />
        <circle cx="400" cy="300" r="72" fill="none" stroke={glowing ? '#f7d47a' : '#d7e2ea'} strokeWidth="1.5" opacity="0.8" />

        {capsules.map((_, i) => {
          const angle = (i * 360) / capsules.length - 90
          const rad = (angle * Math.PI) / 180
          const cx = 400 + Math.cos(rad) * 255
          const cy = 300 + Math.sin(rad) * 255
          const user = bySeat.get(i)
          const isWinner = winnerSeat === i
          const clipId = `seatClip-${i}`
          return (
            <g key={`cap-${i}`}>
              <defs>
                <clipPath id={clipId}><circle cx="0" cy="22" r="14" /></clipPath>
              </defs>
              <line x1={400 + Math.cos(rad) * 246} y1={300 + Math.sin(rad) * 246} x2={400 + Math.cos(rad) * 264} y2={300 + Math.sin(rad) * 264} stroke={isWinner ? '#ffe28a' : user ? '#f7d47a' : '#eef5f8'} strokeWidth={isWinner ? 5 : user ? 4 : 3} />
              <g transform={`translate(${cx} ${cy})`} filter={isWinner ? 'url(#goldGlow)' : undefined}>
                <line x1="0" y1="-4" x2="0" y2="10" stroke={isWinner ? '#ffe28a' : user ? '#f7d47a' : '#e8eff4'} strokeWidth="2" />
                {user ? (
                  <>
                    <circle cx="0" cy="22" r={isWinner ? 20 : 18} fill={isWinner ? '#f0b429' : '#f0b429'} fillOpacity={isWinner ? 0.35 : 0.18} />
                    <circle cx="0" cy="22" r="15" fill="#10211a" stroke={isWinner ? '#ffe28a' : '#f0b429'} strokeWidth={isWinner ? 3 : 2.5} />
                    {user.photo ? (
                      <>
                        <image href={user.photo} x="-14" y="8" width="28" height="28" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId})`} />
                        <circle cx="0" cy="22" r="14" fill="none" stroke={isWinner ? '#ffe28a' : '#f7d47a'} strokeWidth="1.5" />
                      </>
                    ) : (
                      <>
                        <circle cx="0" cy="22" r="14" fill="#1a4a3a" />
                        <text x="0" y="27" textAnchor="middle" fontSize="14" fontWeight="700" fill="#f7d47a">{user.name.charAt(0).toUpperCase()}</text>
                      </>
                    )}
                    <rect x="-28" y="42" width="56" height="16" rx="8" fill={isWinner ? '#3a2a08' : '#10211a'} fillOpacity="0.95" stroke={isWinner ? '#ffe28a' : '#f0b429'} strokeWidth="1" />
                    <text x="0" y="53" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff7dd">{user.name.length > 10 ? user.name.slice(0, 10) + '...' : user.name}</text>
                    {isWinner && <text x="0" y="70" textAnchor="middle" fontSize="8" fontWeight="800" fill="#ffe28a">WINNER</text>}
                  </>
                ) : (
                  <>
                    <ellipse cx="0" cy="22" rx="12" ry="15" fill="#dff2ff" fillOpacity="0.95" stroke="#f5fbff" strokeWidth="2" />
                    <ellipse cx="0" cy="20" rx="6" ry="7" fill="#aeddff" fillOpacity="0.9" />
                    <rect x="-7" y="31" width="14" height="4" rx="2" fill="#c8d7e2" />
                  </>
                )}
              </g>
            </g>
          )
        })}

        <circle cx="400" cy="300" r="28" fill="none" stroke="#f2f7fa" strokeWidth="4" />
      </g>
    </svg>
  )
}

export default function LondonEyePage() {
  const join = useMemo(() => getJoinData(), [])
  const [seatedUsers, setSeatedUsers] = useState<SeatedUser[]>(() => loadSeated())
  const [mySeat, setMySeat] = useState<number | null>(null)
  const [fullMsg, setFullMsg] = useState<string | null>(null)
  const [drawAt, setDrawAt] = useState(() => getOrCreateDrawAt())
  const [now, setNow] = useState(Date.now())
  const [result, setResult] = useState<DrawResult | null>(() => loadResult())
  const [phase, setPhase] = useState<'waiting' | 'spinning_wheel' | 'winner_picked' | 'spinning_gift' | 'done'>(result ? 'done' : 'waiting')
  const [giftHighlight, setGiftHighlight] = useState<number | null>(result?.giftNumber ?? null)
  const [wheelGlow, setWheelGlow] = useState(false)
  const [liveWinnerSeat, setLiveWinnerSeat] = useState<number | null>(result?.winnerSeat ?? null)
  const drawStarted = useRef(false)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const initialCleanupDone = useRef(false)

  // Shared sync so all users see same seats/timer/result (Node API when available)
  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const [users, state, ensuredAt] = await Promise.all([fetchSeatedUsers(), fetchDrawState(), sbEnsureDrawAt()])
        if (!alive) return
        let nextUsers = users
        // On first load after refresh, don't keep the user sitting automatically
        if (!initialCleanupDone.current) {
          initialCleanupDone.current = true
          const mine = users.find((u) => u.name === join.name && u.photo === join.photo)
          if (mine) {
            nextUsers = users.filter((u) => !(u.seat === mine.seat && u.name === mine.name))
            setMySeat(null)
            sbRemoveSeat(mine.seat, mine.name).catch(console.error)
          }
        }
        setSeatedUsers(nextUsers)
        localStorage.setItem(SEATS_KEY, JSON.stringify(nextUsers))
        if (ensuredAt) { setDrawAt(ensuredAt); localStorage.setItem(DRAW_AT_KEY, ensuredAt) }
        if (state.drawAt) { setDrawAt(state.drawAt); localStorage.setItem(DRAW_AT_KEY, state.drawAt) }
        if (state.result) {
          setResult(state.result)
          setGiftHighlight(state.result.giftNumber)
          setLiveWinnerSeat(state.result.winnerSeat)
          setPhase('done')
          localStorage.setItem(DRAW_RESULT_KEY, JSON.stringify(state.result))
        }
      } catch (e) {
        console.error('sync error', e)
      }
    }
    load()
    const poll = window.setInterval(load, 4000)
    return () => { alive = false; window.clearInterval(poll) }
  }, [join.name, join.photo])

  const timeLeft = timeLeftParts(drawAt)
  const drawReached = timeLeft.total <= 0

  // Auto-run draw once when time reaches zero (if there are seated users and no result)
  useEffect(() => {
    if (!drawReached || result) return
    if (seatedUsers.length === 0) return
    if (drawStarted.current) return
    drawStarted.current = true

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

    const run = async () => {
      
      setPhase('spinning_wheel')
      setWheelGlow(true)
      await sleep(4200) // wheel spins with glow


      const winner = seatedUsers[secureIndex(seatedUsers.length)]

      setLiveWinnerSeat(winner.seat)
      setPhase('winner_picked')
      await sleep(1400)

      setPhase('spinning_gift')
      // spin gift highlight left-to-right
      let current = 1
      const totalSteps = 28 + secureIndex(10)
      const finalGift = 1 + secureIndex(10)
      for (let i = 0; i < totalSteps; i++) {
        setGiftHighlight(current)
        current = current >= 10 ? 1 : current + 1
        const t = 70 + Math.floor((i / totalSteps) * 180)
        await sleep(t)
      }
      // land on final
      setGiftHighlight(finalGift)
      const final: DrawResult = {
        winnerSeat: winner.seat,
        winnerName: winner.name,
        giftNumber: finalGift,
        drawnAt: new Date().toISOString(),
      }

      saveResult(final)
      setResult(final)
      setPhase('done')
      setWheelGlow(false)
    }

    run()
  }, [drawReached, result, seatedUsers])

  const handleSit = async () => {
    setFullMsg(null)
    if (mySeat !== null) {
      // stand up
      const next = seatedUsers.filter((u) => !(u.seat === mySeat && u.name === join.name))
      setSeatedUsers(next)
      saveSeated(next)
      try { await sbRemoveSeat(mySeat, join.name) } catch (e) { console.error(e) }
      setMySeat(null)
      return
    }
    const existing = seatedUsers.find((u) => u.name === join.name && u.photo === join.photo)
    if (existing) { setMySeat(existing.seat); return }
    const used = seatedUsers.map((u) => u.seat)
    if (used.length >= TOTAL_CAPSULES) {
      setFullMsg('All seats on the wheel are taken. No more users can join.')
      return
    }
    const seat = pickSeat(used)
    const newUser = { name: join.name, photo: join.photo, seat }
    const next = [...seatedUsers, newUser]
    setSeatedUsers(next)
    saveSeated(next)
    try { await sbSaveSeat(newUser) } catch (e) { console.error(e) }
    setMySeat(seat)
  }

  const seated = mySeat !== null
  const winnerSeat = result?.winnerSeat ?? liveWinnerSeat
  const spinning = phase === 'spinning_wheel' || phase === 'spinning_gift' || phase === 'winner_picked'

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#08131a]">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_18%,rgba(240,180,41,0.16),transparent_60%),radial-gradient(ellipse_50%_40%_at_20%_70%,rgba(72,140,190,0.18),transparent_60%),linear-gradient(180deg,#0a1822_0%,#08131a_55%,#050d12_100%)]" />
      <div className="absolute inset-0 festive-dots opacity-10 pointer-events-none" />
      <SantaFlyby />
      <FlyingBirds />

      <div className="container-page relative z-10 flex min-h-screen flex-col items-center justify-center py-10 text-center">
        <p className="section-kicker bg-gold-400/15 text-gold-100 border-gold-300/30">Welcome</p>
        <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
          Take a <span className="text-gold-300">seat</span>
        </h1>
        <button type="button" onClick={handleSit} disabled={!seated && seatedUsers.length >= TOTAL_CAPSULES} className="btn-primary mt-6 !px-8 !py-4 text-base">
          {seated ? 'Stand' : (seatedUsers.length >= TOTAL_CAPSULES ? 'Seats full' : 'Sit')}
        </button>
        {seated && <p className="mt-3 text-sm text-gold-200">{join.name.split(' ')[0]}, you&apos;re seated. Enjoy the view.</p>}
        {fullMsg && <p className="mt-3 text-sm text-red-300">{fullMsg}</p>}
        <p className="mt-2 text-xs text-white/50">{seatedUsers.length}/{TOTAL_CAPSULES} seats taken</p>
        <p className="mt-1 text-sm text-gold-200">Your chance to win: <span className="font-semibold text-gold-300">{(100 / (seatedUsers.length + (seated ? 0 : 1))).toFixed(1)}%</span> <span className="text-white/50">(more users = lower chance)</span></p>

        {/* Timer */}
        <div className="mt-6 w-full max-w-[760px] rounded-2xl border border-gold-400/20 bg-white/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-200/80">Draw countdown (10 days)</p>
          {!drawReached ? (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {[
                { label: 'Days', value: timeLeft.days },
                { label: 'Hours', value: timeLeft.hours },
                { label: 'Min', value: timeLeft.minutes },
                { label: 'Sec', value: timeLeft.seconds },
              ].map((b) => (
                <div key={b.label} className="rounded-xl bg-black/20 px-2 py-3">
                  <p className="font-display text-2xl font-bold text-gold-200">{String(b.value).padStart(2, '0')}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-white/55">{b.label}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm font-medium text-gold-200">
              {result ? 'Draw completed!' : (seatedUsers.length === 0 ? 'Time reached - waiting for seated users.' : (phase === 'spinning_wheel' ? 'London Eye is spinning to pick a winner...' : phase === 'spinning_gift' ? 'Choosing the winning gift...' : 'Time reached!'))}
            </p>
          )}
        </div>

        {/* Gifts */}
        <div className="mt-6 w-full max-w-[760px]">
          <p className="mb-3 text-sm font-medium text-white/80">Gifts</p>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
              const active = giftHighlight === n
              const won = result?.giftNumber === n
              return (
                <div key={n} className={`rounded-xl border px-2 py-3 text-center transition-all duration-200 ${won ? 'border-gold-300 bg-gold-400/20 shadow-[0_0_25px_rgba(240,180,41,0.35)] scale-105' : active ? 'border-gold-300 bg-gold-400/20 shadow-[0_0_20px_rgba(240,180,41,0.25)]' : 'border-gold-400/20 bg-white/5'}`}>
                  <div className={`mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-full ${won || active ? 'bg-gold-400/30 text-gold-200' : 'bg-gold-400/15 text-gold-300'}`}>
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8" />
                      <path d="M15 22v-10" /><path d="M9 22v-10" /><path d="M2 7h20v5H2z" />
                      <path d="M12 7c-1.5 0-4-1-4-3s1.5-3 4-1c2.5-2 4-1 4 1s-2.5 3-4 3z" />
                    </svg>
                  </div>
                  <p className="text-[11px] font-semibold text-white">Gift {n}</p>
                  <p className="mt-0.5 text-[10px] text-white/45">{won ? 'WIN!' : 'Hidden'}</p>
                </div>
              )
            })}
          </div>
        </div>

        {result && (
          <div className="mt-6 w-full max-w-[760px] rounded-2xl border border-gold-400/30 bg-gold-400/10 px-6 py-5 text-center shadow-[0_0_30px_rgba(240,180,41,0.12)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-200/80">Winner announced</p>
            <p className="mt-2 font-display text-2xl font-bold text-white">{result.winnerName}</p>
            <p className="mt-2 text-sm text-gold-100">Won <span className="font-semibold text-gold-300">Gift {result.giftNumber}</span></p>
          </div>
        )}

        <div className="mt-6 w-full max-w-[760px]">
          <div className={`relative mx-auto w-full ${wheelGlow || phase === 'spinning_wheel' ? 'drop-shadow-[0_0_35px_rgba(240,180,41,0.45)]' : ''}`} style={{ aspectRatio: '800 / 760' }}>
            {/* Base structure */}
            <svg viewBox="0 0 800 760" className="absolute inset-0 h-full w-full" aria-label="London Eye">
              <defs>
                <linearGradient id="legA" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e5ebef" />
                  <stop offset="100%" stopColor="#7e8b96" />
                </linearGradient>
                <linearGradient id="legB" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#cfd8df" />
                  <stop offset="100%" stopColor="#6f7c87" />
                </linearGradient>
                <radialGradient id="hubGrad" cx="35%" cy="35%" r="70%">
                  <stop offset="0%" stopColor="#ffe8a3" />
                  <stop offset="100%" stopColor="#d99a1a" />
                </radialGradient>
              </defs>
              <ellipse cx="400" cy="700" rx="320" ry="28" fill="#000" fillOpacity="0.22" />
              <path d="M150 700h500l-35 26H185z" fill="#34414b" />
              <path d="M185 700h430l-18 10H203z" fill="#4a5965" />
              <line x1="400" y1="315" x2="400" y2="700" stroke="#b9c6d0" strokeWidth="12" />
              <line x1="400" y1="330" x2="505" y2="700" stroke="#aebac5" strokeWidth="8" />
              <path d="M400 285 L235 700 L282 700 L400 390 L518 700 L565 700 Z" fill="url(#legA)" />
              <path d="M400 320 L300 700 L332 700 L400 420 L468 700 L500 700 Z" fill="url(#legB)" opacity="0.35" />
              <rect x="325" y="505" width="150" height="18" rx="4" fill="#b8c5cf" />
              <rect x="300" y="575" width="200" height="18" rx="4" fill="#b8c5cf" />
              <rect x="365" y="430" width="70" height="16" rx="4" fill="#c2ccd5" />
              <circle cx="400" cy="300" r="42" fill="#cfd9e1" stroke="#eef3f6" strokeWidth="6" />
            </svg>

            <motion.div
              className="absolute inset-0 h-full w-full"
              animate={{ rotate: 360 }}
              transition={{ duration: phase === 'spinning_wheel' ? 8 : 45, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: '50% 39.4737%' }}
            >
              <Wheel seatedUsers={seatedUsers} winnerSeat={winnerSeat} glowing={wheelGlow || phase === 'spinning_wheel'} />
            </motion.div>

            <svg viewBox="0 0 800 760" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <radialGradient id="hubGrad2" cx="35%" cy="35%" r="70%">
                  <stop offset="0%" stopColor="#ffe8a3" />
                  <stop offset="100%" stopColor="#d99a1a" />
                </radialGradient>
              </defs>
              <circle cx="400" cy="300" r="18" fill="url(#hubGrad2)" />
              <circle cx="400" cy="300" r="14" fill="url(#hubGrad2)" stroke="#fff3c9" strokeWidth="2" />
              <circle cx="400" cy="300" r="5" fill="#fff8dc" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
