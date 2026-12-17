import { useEffect, useMemo, useState } from 'react'
import { Users, Gift, Trophy, Timer, Trash2, RotateCcw, Save, Plus, Pencil } from 'lucide-react'
import { fetchSeatedUsers, saveSeatedUser, removeSeatedUser, clearSeatedUsers, fetchDrawState, ensureDrawAt, saveDrawResult, resetDrawTimer, setDrawTimePast, clearDrawResult, clearAllShared, type SeatedUser, type DrawResult } from '@/lib/sharedStore'

const TOTAL_SEATS = 24

function fmt(ms: number) {
  const total = Math.max(0, ms)
  const s = Math.floor((total / 1000) % 60)
  const m = Math.floor((total / 1000 / 60) % 60)
  const h = Math.floor((total / (1000 * 60 * 60)) % 24)
  const d = Math.floor(total / (1000 * 60 * 60 * 24))
  return `${d}d ${h}h ${m}m ${s}s`
}

export default function AdminPage() {
  const [seated, setSeated] = useState<SeatedUser[]>([])
  const [result, setResult] = useState<DrawResult | null>(null)
  const [drawAt, setDrawAt] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now())
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const [winnerSeat, setWinnerSeat] = useState<string>('')
  const [giftNumber, setGiftNumber] = useState<string>('1')

  // edit/add form
  const [editSeat, setEditSeat] = useState<string>('0')
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editPhoto, setEditPhoto] = useState<string | null>(null)

  const load = async () => {
    try {
      const [users, state, ensured] = await Promise.all([fetchSeatedUsers(), fetchDrawState(), ensureDrawAt()])
      setSeated(users)
      setResult(state.result)
      setDrawAt(state.drawAt || ensured)
      if (!winnerSeat && users.length > 0) setWinnerSeat(String(users[0].seat))
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => { load() }, [])
  useEffect(() => {
    const id = setInterval(() => { setNow(Date.now()); load() }, 4000)
    return () => clearInterval(id)
  }, [])

  const timeLeft = drawAt ? new Date(drawAt).getTime() - now : null

  const onEditPhoto = (file: File | undefined) => {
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
        if (!ctx) { setEditPhoto(String(reader.result)); return }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        setEditPhoto(canvas.toDataURL('image/jpeg', 0.82))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const saveSeat = async () => {
    const seat = Number(editSeat)
    const name = editName.trim()
    if (!name) { setSavedMsg('Enter a name.'); return }
    if (!Number.isInteger(seat) || seat < 0 || seat >= TOTAL_SEATS) { setSavedMsg('Seat must be 0-23.'); return }
    await saveSeatedUser({ seat, name, phone: editPhone.trim() || null, photo: editPhoto })
    setSavedMsg(`Saved seat #${seat + 1} (${name}).`)
    setEditName(''); setEditPhone(''); setEditPhoto(null)
    await load()
  }

  const editExisting = (u: SeatedUser) => {
    setEditSeat(String(u.seat))
    setEditName(u.name)
    setEditPhone(u.phone || '')
    setEditPhoto(u.photo || null)
  }

  const deleteSeat = async (u: SeatedUser) => {
    if (!confirm(`Remove ${u.name} from seat #${u.seat + 1}?`)) return
    await removeSeatedUser(u.seat, u.name)
    await load()
  }

  const saveWinner = async () => {
    setSavedMsg(null)
    const seatNum = Number(winnerSeat)
    const winner = seated.find((u) => u.seat === seatNum)
    if (!winner) { setSavedMsg('Select a seated user first.'); return }
    const gift = Math.min(10, Math.max(1, Number(giftNumber) || 1))
    const next: DrawResult = { winnerSeat: winner.seat, winnerName: winner.name, giftNumber: gift, drawnAt: new Date().toISOString() }
    await saveDrawResult(next)
    await setDrawTimePast()
    setResult(next)
    setSavedMsg(`Saved: ${winner.name} wins Gift ${gift}.`)
    await load()
  }

  const doResetTimer = async () => { if (!confirm('Reset 10-day timer?')) return; const d = await resetDrawTimer(); setDrawAt(d); await load() }
  const doSetNow = async () => { await setDrawTimePast(); setSavedMsg('Draw time set to now.'); await load() }
  const doClearResult = async () => { if (!confirm('Clear draw result?')) return; await clearDrawResult(); setResult(null); await load() }
  const doClearSeats = async () => { if (!confirm('Clear all seats?')) return; await clearSeatedUsers(); await load() }
  const doClearAll = async () => { if (!confirm('Clear all data?')) return; await clearAllShared(); await load() }

  const saveDrawAtManual = async () => {
    if (!drawAt) return
    await setDrawTimePast() // not right; need direct set
  }

  return (
    <div className="min-h-screen bg-[#08131a] text-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300/80">Admin</p>
        <h1 className="mt-3 font-display text-4xl font-bold">LuckyGift Dashboard</h1>
        <p className="mt-2 text-sm text-white/60">Private admin view (link only).</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5"><div className="flex items-center justify-between"><p className="text-sm text-white/60">Seated users</p><Users className="h-4 w-4 text-gold-300" /></div><p className="mt-3 font-display text-3xl font-bold">{seated.length}/{TOTAL_SEATS}</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5"><div className="flex items-center justify-between"><p className="text-sm text-white/60">Chance (next)</p><Trophy className="h-4 w-4 text-gold-300" /></div><p className="mt-3 font-display text-3xl font-bold">{(100 / (seated.length + 1)).toFixed(1)}%</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5"><div className="flex items-center justify-between"><p className="text-sm text-white/60">Timer</p><Timer className="h-4 w-4 text-gold-300" /></div><p className="mt-3 text-lg font-semibold">{timeLeft == null ? 'Not set' : timeLeft <= 0 ? 'Reached' : fmt(timeLeft)}</p></div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5"><div className="flex items-center justify-between"><p className="text-sm text-white/60">Winner</p><Gift className="h-4 w-4 text-gold-300" /></div><p className="mt-3 text-lg font-semibold">{result ? `${result.winnerName} (Gift ${result.giftNumber})` : 'Not drawn'}</p></div>
        </div>

        <div className="mt-8 rounded-2xl border border-gold-400/20 bg-gold-400/5 p-5">
          <h2 className="font-display text-xl font-bold text-gold-100">Choose winner & gift</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-white/80">Winner (seated user)</label>
              <select value={winnerSeat} onChange={(e) => setWinnerSeat(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#12241d] px-4 py-3 text-sm text-white outline-none focus:border-gold-400">
                <option value="" disabled>Select a user</option>
                {[...seated].sort((a,b)=>a.seat-b.seat).map((u) => <option key={`${u.seat}-${u.name}`} value={String(u.seat)}>#{u.seat + 1} - {u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-white/80">Gift number</label>
              <select value={giftNumber} onChange={(e) => setGiftNumber(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#12241d] px-4 py-3 text-sm text-white outline-none focus:border-gold-400">
                {Array.from({ length: 10 }).map((_, i) => <option key={i + 1} value={String(i + 1)}>Gift {i + 1}</option>)}
              </select>
            </div>
            <div className="flex items-end">
              <button type="button" onClick={saveWinner} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 px-5 py-3 text-sm font-semibold text-forest-950 hover:bg-gold-300"><Save className="h-4 w-4" /> Save winner</button>
            </div>
          </div>
          {savedMsg && <p className="mt-4 text-sm text-emerald-200">{savedMsg}</p>}
        </div>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 className="font-display text-xl font-bold">Add / edit seat</h2>
          <p className="mt-1 text-sm text-white/60">Seats are permanent until you remove/change them here.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1.5 block text-sm text-white/80">Seat (1-24)</label>
              <input type="number" min={1} max={24} value={Number(editSeat) + 1} onChange={(e) => setEditSeat(String(Math.max(1, Math.min(24, Number(e.target.value))) - 1))} className="w-full rounded-xl border border-white/15 bg-[#12241d] px-4 py-3 text-sm text-white outline-none focus:border-gold-400" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-white/80">Name</label>
              <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#12241d] px-4 py-3 text-sm text-white outline-none focus:border-gold-400" placeholder="Name" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-white/80">Phone</label>
              <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#12241d] px-4 py-3 text-sm text-white outline-none focus:border-gold-400" placeholder="+237..." />
            </div>
            <div>
              <label className="mb-1.5 block text-sm text-white/80">Photo</label>
              <input type="file" accept="image/*" onChange={(e) => onEditPhoto(e.target.files?.[0])} className="block w-full text-xs text-white/70" />
              {editPhoto && <img src={editPhoto} alt="preview" className="mt-2 h-10 w-10 rounded-full object-cover" />}
            </div>
            <div className="flex items-end">
              <button type="button" onClick={saveSeat} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 px-5 py-3 text-sm font-semibold text-forest-950 hover:bg-gold-300"><Plus className="h-4 w-4" /> Save seat</button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={doResetTimer} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><RotateCcw className="h-4 w-4" /> Reset 10-day timer</button>
          <button onClick={doSetNow} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><Timer className="h-4 w-4" /> Set draw time to now</button>
          <button onClick={doClearResult} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><Trash2 className="h-4 w-4" /> Clear result</button>
          <button onClick={doClearSeats} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10"><Trash2 className="h-4 w-4" /> Clear seats</button>
          <button onClick={doClearAll} className="inline-flex items-center gap-2 rounded-full border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-200 hover:bg-red-500/20"><Trash2 className="h-4 w-4" /> Clear all data</button>
        </div>

        <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-display text-xl font-bold">Seated users (permanent)</h2>
            <p className="mt-1 text-sm text-white/60">Edit or remove any seat.</p>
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
                    <th className="px-5 py-3 font-medium">Phone</th>
                    <th className="px-5 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[...seated].sort((a,b)=>a.seat-b.seat).map((u) => (
                    <tr key={`${u.seat}-${u.name}`} className="border-t border-white/10">
                      <td className="px-5 py-3 text-white/80">#{u.seat + 1}</td>
                      <td className="px-5 py-3"><div className="h-9 w-9 overflow-hidden rounded-full bg-white/10">{u.photo ? <img src={u.photo} alt={u.name} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-xs text-white/50">{u.name.charAt(0).toUpperCase()}</div>}</div></td>
                      <td className="px-5 py-3 font-medium">{u.name}</td>
                      <td className="px-5 py-3 text-white/70">{u.phone || '-'}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-2">
                          <button onClick={() => editExisting(u)} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs hover:bg-white/10"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                          <button onClick={() => deleteSeat(u)} className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-200 hover:bg-red-500/20"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
                        </div>
                      </td>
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
