import { useEffect, useMemo, useState } from 'react'
import { Users, Gift, Trophy, Timer, Trash2, RotateCcw, Save } from 'lucide-react'

type SeatedUser = { name: string; photo: string | null; seat: number; phone?: string }
type DrawResult = { winnerSeat: number; winnerName: string; giftNumber: number; drawnAt: string }

const SEATS_KEY = 'luckygift_seated_users'
const DRAW_AT_KEY = 'luckygift_draw_at'
const DRAW_RESULT_KEY = 'luckygift_draw_result'
const USER_KEY = 'luckygift_user'
const TOTAL_SEATS = 24

function loadSeated(): SeatedUser[] {
  try { const raw = localStorage.getItem(SEATS_KEY); return raw ? JSON.parse(raw) : [] } catch { return [] }
}
function loadResult(): DrawResult | null {
  try { const raw = localStorage.getItem(DRAW_RESULT_KEY); return raw ? JSON.parse(raw) : null } catch { return null }
}
function loadDrawAt() { return localStorage.getItem(DRAW_AT_KEY) }
function loadCurrentUser() {
  try { const raw = localStorage.getItem(USER_KEY); return raw ? JSON.parse(raw) : null } catch { return null }
}

function fmt(ms: number) {
  const total = Math.max(0, ms)
  const s = Math.floor((total / 1000) % 60)
  const m = Math.floor((total / 1000 / 60) % 60)
  const h = Math.floor((total / (1000 * 60 * 60)) % 24)
  const d = Math.floor(total / (1000 * 60 * 60 * 24))
  return `${d}d ${h}h ${m}m ${s}s`
}

export default function AdminPage() {
  const [seated, setSeated] = useState<SeatedUser[]>(() => loadSeated())
  const [result, setResult] = useState<DrawResult | null>(() => loadResult())
  const [drawAt, setDrawAt] = useState<string | null>(() => loadDrawAt())
  const [now, setNow] = useState(Date.now())
  const currentUser = useMemo(() => loadCurrentUser(), [])

  const [winnerSeat, setWinnerSeat] = useState<string>('')
  const [giftNumber, setGiftNumber] = useState<string>('1')
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now())
      setSeated(loadSeated())
      setResult(loadResult())
      setDrawAt(loadDrawAt())
    }, 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    // keep selection in sync when users load / change
    if (winnerSeat === '' && seated.length > 0) {
      setWinnerSeat(String(seated[0].seat))
    }
  }, [seated, winnerSeat])

  const timeLeft = drawAt ? new Date(drawAt).getTime() - now : null

  const clearSeats = () => {
    if (!confirm('Clear all seated users?')) return
    localStorage.removeItem(SEATS_KEY)
    setSeated([])
    setWinnerSeat('')
  }
  const clearResult = () => {
    if (!confirm('Clear draw result?')) return
    localStorage.removeItem(DRAW_RESULT_KEY)
    setResult(null)
    setSavedMsg(null)
  }
  const resetTimer = () => {
    if (!confirm('Reset 10-day timer from now?')) return
    const d = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString()
    localStorage.setItem(DRAW_AT_KEY, d)
    setDrawAt(d)
  }
  const forceDrawNow = () => {
    const d = new Date(Date.now() - 5000).toISOString()
    localStorage.setItem(DRAW_AT_KEY, d)
    setDrawAt(d)
    setSavedMsg('Timer set to past (draw time reached).')
  }
  const clearAll = () => {
    if (!confirm('Clear all local data (users, seats, timer, result)?')) return
    localStorage.removeItem(SEATS_KEY)
    localStorage.removeItem(DRAW_RESULT_KEY)
    localStorage.removeItem(DRAW_AT_KEY)
    localStorage.removeItem(USER_KEY)
    sessionStorage.removeItem('luckygift_join')
    setSeated([]); setResult(null); setDrawAt(null); setWinnerSeat(''); setSavedMsg(null)
  }

  const saveWinner = () => {
    setSavedMsg(null)
    const seatNum = Number(winnerSeat)
    const winner = seated.find((u) => u.seat === seatNum)
    if (!winner) { setSavedMsg('Select a seated user first.'); return }
    const gift = Math.min(10, Math.max(1, Number(giftNumber) || 1))
    const next: DrawResult = {
      winnerSeat: winner.seat,
      winnerName: winner.name,
      giftNumber: gift,
      drawnAt: new Date().toISOString(),
    }
    localStorage.setItem(DRAW_RESULT_KEY, JSON.stringify(next))
    // also mark draw time as reached so the page shows completed state
    const past = new Date(Date.now() - 5000).toISOString()
    localStorage.setItem(DRAW_AT_KEY, past)
    setDrawAt(past)
    setResult(next)
    setSavedMsg(`Saved: ${winner.name} wins Gift ${gift}. Open /london-eye to see it.`)
  }

  return (
    <div className="min-h-screen bg-[#08131a] text-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300/80">Admin</p>
        <h1 className="mt-3 font-display text-4xl font-bold">LuckyGift Dashboard</h1>
        <p className="mt-2 text-sm text-white/60">Private admin view (accessible by link only).</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between"><p className="text-sm text-white/60">Seated users</p><Users className="h-4 w-4 text-gold-300" /></div>
            <p className="mt-3 font-display text-3xl font-bold">{seated.length}/{TOTAL_SEATS}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between"><p className="text-sm text-white/60">Chance (next)</p><Trophy className="h-4 w-4 text-gold-300" /></div>
            <p className="mt-3 font-display text-3xl font-bold">{(100 / (seated.length + 1)).toFixed(1)}%</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between"><p className="text-sm text-white/60">Timer</p><Timer className="h-4 w-4 text-gold-300" /></div>
            <p className="mt-3 text-lg font-semibold">{timeLeft == null ? 'Not set' : timeLeft <= 0 ? 'Reached' : fmt(timeLeft)}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between"><p className="text-sm text-white/60">Winner</p><Gift className="h-4 w-4 text-gold-300" /></div>
            <p className="mt-3 text-lg font-semibold">{result ? `${result.winnerName} (Gift ${result.giftNumber})` : 'Not drawn'}</p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-gold-400/20 bg-gold-400/5 p-5">
          <h2 className="font-display text-xl font-bold text-gold-100">Choose winner & gift</h2>
          <p className="mt-1 text-sm text-white/60">Manually select who wins and which gift. This saves the result and marks the draw as completed.</p>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-white/80">Winner (seated user)</label>
              <select
                value={winnerSeat}
                onChange={(e) => setWinnerSeat(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#12241d] px-4 py-3 text-sm text-white outline-none focus:border-gold-400"
              >
                <option value="" disabled>Select a user</option>
                {[...seated].sort((a,b)=>a.seat-b.seat).map((u) => (
                  <option key={`${u.seat}-${u.name}`} value={String(u.seat)}>
                    #{u.seat + 1} - {u.name}
                  </option>
                ))}
              </select>
              {seated.length === 0 && <p className="mt-2 text-xs text-amber-200/80">No seated users yet. Seat a user first.</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-white/80">Gift number</label>
              <select
                value={giftNumber}
                onChange={(e) => setGiftNumber(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#12241d] px-4 py-3 text-sm text-white outline-none focus:border-gold-400"
              >
                {Array.from({ length: 10 }).map((_, i) => (
                  <option key={i + 1} value={String(i + 1)}>Gift {i + 1}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={saveWinner}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 px-5 py-3 text-sm font-semibold text-forest-950 hover:bg-gold-300"
              >
                <Save className="h-4 w-4" /> Save winner
              </button>
            </div>
          </div>

          {savedMsg && <p className="mt-4 text-sm text-emerald-200">{savedMsg}</p>}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={resetTimer} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><RotateCcw className="h-4 w-4" /> Reset 10-day timer</button>
          <button onClick={forceDrawNow} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><Timer className="h-4 w-4" /> Set draw time to now</button>
          <button onClick={clearResult} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><Trash2 className="h-4 w-4" /> Clear result</button>
          <button onClick={clearSeats} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><Trash2 className="h-4 w-4" /> Clear seats</button>
          <button onClick={clearAll} className="inline-flex items-center gap-2 rounded-full border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-200 hover:bg-red-500/20"><Trash2 className="h-4 w-4" /> Clear all data</button>
        </div>

        {currentUser && (
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5">
            <h2 className="font-display text-xl font-bold">Current saved user (this browser)</h2>
            <div className="mt-4 flex items-center gap-4">
              <div className="h-14 w-14 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15">
                {currentUser.photo ? <img src={currentUser.photo} alt={currentUser.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-white/40"><Users className="h-6 w-6" /></div>}
              </div>
              <div className="text-sm">
                <p><span className="text-white/50">Name:</span> {currentUser.name || '-'}</p>
                <p className="mt-1"><span className="text-white/50">Phone:</span> {currentUser.phone || '-'}</p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-display text-xl font-bold">Seated users</h2>
            <p className="mt-1 text-sm text-white/60">Users currently seated on the London Eye.</p>
          </div>
          {seated.length === 0 ? (
            <div className="px-5 py-10 text-sm text-white/60">No users seated yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-white/[0.03] text-white/60">
                  <tr>
                    <th className="px-5 py-3 font-medium">Seat</th>
                    <th className="px-5 py-3 font-medium">Photo</th>
                    <th className="px-5 py-3 font-medium">Name</th>
                  </tr>
                </thead>
                <tbody>
                  {[...seated].sort((a,b)=>a.seat-b.seat).map((u) => (
                    <tr key={`${u.seat}-${u.name}`} className="border-t border-white/10">
                      <td className="px-5 py-3 text-white/80">#{u.seat + 1}</td>
                      <td className="px-5 py-3">
                        <div className="h-9 w-9 overflow-hidden rounded-full bg-white/10">
                          {u.photo ? <img src={u.photo} alt={u.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-xs text-white/50">{u.name.charAt(0).toUpperCase()}</div>}
                        </div>
                      </td>
                      <td className="px-5 py-3 font-medium">{u.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {result && (
          <div className="mt-8 rounded-2xl border border-gold-400/30 bg-gold-400/10 p-5">
            <h2 className="font-display text-xl font-bold text-gold-100">Draw result</h2>
            <p className="mt-2 text-sm text-white/80">Winner: <span className="font-semibold text-white">{result.winnerName}</span> (seat #{result.winnerSeat + 1})</p>
            <p className="mt-1 text-sm text-white/80">Gift: <span className="font-semibold text-gold-200">Gift {result.giftNumber}</span></p>
            <p className="mt-1 text-sm text-white/60">Drawn at: {new Date(result.drawnAt).toLocaleString()}</p>
          </div>
        )}
      </div>
    </div>
  )
}
