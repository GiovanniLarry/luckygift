import { Link } from 'react-router-dom'
import { Gift } from 'lucide-react'

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#091510]/90 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-900 text-gold-300 shadow-sm ring-1 ring-gold-400/30">
            <Gift className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-white">
            Lucky<span className="text-gold-300">Gift</span>
          </span>
        </Link>
      </div>
    </header>
  )
}
