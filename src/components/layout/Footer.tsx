import { Link } from 'react-router-dom'
import { Gift, Heart } from 'lucide-react'

export function Footer() {
  return (
    <footer className="border-t border-black/5 bg-[#f2f5f3] dark:border-white/10 dark:bg-[#08130f]">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-900 text-gold-300 ring-1 ring-gold-400/30">
              <Gift className="h-5 w-5" />
            </span>
            <span className="font-display text-2xl font-bold text-emerald-950 dark:text-white">
              Lucky<span className="text-gold-600 dark:text-gold-300">Gift</span>
            </span>
          </div>
          <p className="mt-4 max-w-md text-sm leading-7 text-emerald-950/70 dark:text-white/70">
            A festive giveaway platform where anyone can create a gift draw, share a unique link, and let fairness do the magic. Built for Christmas, New Year, and every celebration worth sharing.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 text-sm text-emerald-950/70 dark:text-white/70">
            Made with <Heart className="h-4 w-4 fill-rose-400 text-rose-400" /> for moments that bring people together.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-emerald-950 dark:text-white">Product</h4>
          <ul className="mt-4 space-y-3 text-sm text-emerald-950/75 dark:text-white/70">
            <li><Link to="/how-it-works" className="hover:text-gold-700 dark:hover:text-gold-300">How it works</Link></li>
            <li><Link to="/register" className="hover:text-gold-700 dark:hover:text-gold-300">Create a giveaway</Link></li>
            <li><Link to="/dashboard" className="hover:text-gold-700 dark:hover:text-gold-300">Dashboard</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-emerald-950 dark:text-white">Trust & fairness</h4>
          <ul className="mt-4 space-y-3 text-sm text-emerald-950/75 dark:text-white/70">
            <li>Crypto-secure draws</li>
            <li>One entry per phone per giveaway</li>
            <li>Private participant contacts</li>
            <li>Organizer-only management</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-black/5 py-5 dark:border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 text-xs text-emerald-950/60 dark:text-white/50 sm:flex-row">
          <p>© {new Date().getFullYear()} LuckyGift. All rights reserved.</p>
          <p>Give a gift. Share the joy. Win a surprise.</p>
        </div>
      </div>
    </footer>
  )
}
