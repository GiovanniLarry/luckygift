import { motion } from 'framer-motion'

function SantaSleigh({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 140" className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sleighBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d94a4a" />
          <stop offset="100%" stopColor="#8f1f1f" />
        </linearGradient>
      </defs>

      {/* motion lines */}
      <g stroke="#fff" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round">
        <line x1="10" y1="70" x2="55" y2="70" />
        <line x1="0" y1="85" x2="35" y2="85" />
        <line x1="18" y1="100" x2="60" y2="100" />
      </g>

      {/* reins */}
      <path d="M145 72 C 190 60, 240 58, 300 62" stroke="#e8d8a8" strokeWidth="2" fill="none" />
      <path d="M145 78 C 190 70, 245 72, 305 78" stroke="#e8d8a8" strokeWidth="1.5" fill="none" />

      {/* reindeer */}
      <g transform="translate(270 35)">
        {/* deer 1 */}
        <g transform="translate(0,10)">
          <path d="M10 35 L35 35 L45 48 L15 48 Z" fill="#8b5a2b" />
          <ellipse cx="38" cy="28" rx="16" ry="10" fill="#a06a3a" />
          <circle cx="58" cy="22" r="7" fill="#a06a3a" />
          <circle cx="61" cy="20" r="1.2" fill="#1a1a1a" />
          <path d="M64 24 L70 26 L64 27 Z" fill="#6b3f1f" />
          <path d="M52 14 L48 4 M52 14 L56 5 M56 8 L60 2" stroke="#d8c7a0" strokeWidth="1.6" />
          <path d="M18 48 L16 62 M30 48 L30 62 M42 48 L44 62" stroke="#6b3f1f" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="66" cy="23" r="2.2" fill="#ff5a5a" />
        </g>
        {/* deer 2 */}
        <g transform="translate(58,0)">
          <path d="M10 35 L35 35 L45 48 L15 48 Z" fill="#7a4e25" />
          <ellipse cx="38" cy="28" rx="16" ry="10" fill="#966233" />
          <circle cx="58" cy="22" r="7" fill="#966233" />
          <circle cx="61" cy="20" r="1.2" fill="#1a1a1a" />
          <path d="M64 24 L70 26 L64 27 Z" fill="#6b3f1f" />
          <path d="M52 14 L48 4 M52 14 L56 5 M56 8 L60 2" stroke="#d8c7a0" strokeWidth="1.6" />
          <path d="M18 48 L16 62 M30 48 L30 62 M42 48 L44 62" stroke="#6b3f1f" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="66" cy="23" r="2.2" fill="#ff7a7a" />
        </g>
      </g>

      {/* sleigh */}
      <g transform="translate(95 45)">
        <path d="M15 50 C 5 50, 0 58, 10 62 H 120 C 138 62, 145 52, 130 45" fill="none" stroke="#d8c7a0" strokeWidth="4" strokeLinecap="round" />
        <path d="M20 20 H 105 C 120 20, 130 30, 125 48 H 20 C 10 48, 8 35, 20 20 Z" fill="url(#sleighBody)" stroke="#f0c9a8" strokeWidth="2" />
        <path d="M25 35 H 118" stroke="#f3d7b8" strokeWidth="2" strokeOpacity="0.7" />
        <circle cx="28" cy="58" r="2.5" fill="#f7d47a" />
        <circle cx="110" cy="58" r="2.5" fill="#f7d47a" />
        {/* gift sack */}
        <path d="M70 5 C 58 8, 52 20, 60 30 H 98 C 108 20, 102 8, 90 5 C 84 -2, 76 -2, 70 5 Z" fill="#7a4e25" />
        <circle cx="76" cy="12" r="4" fill="#f0b429" />
        <circle cx="88" cy="18" r="4" fill="#7dd3fc" />
        <rect x="79" y="16" width="8" height="8" rx="1.5" fill="#6ee7a8" />
      </g>

      {/* Santa */}
      <g transform="translate(140 18)">
        {/* body */}
        <path d="M20 58 C 10 58, 8 42, 18 34 C 24 24, 40 22, 50 30 C 62 38, 62 56, 50 58 Z" fill="#d83f3f" />
        <path d="M18 50 H 54" stroke="#f5efe6" strokeWidth="5" strokeLinecap="round" />
        {/* head */}
        <circle cx="38" cy="24" r="10" fill="#f2c9a5" />
        <path d="M28 24 C 30 30, 46 30, 48 24 C 46 28, 30 28, 28 24 Z" fill="#f5efe6" />
        <circle cx="34" cy="21" r="1.2" fill="#1a1a1a" />
        <circle cx="42" cy="21" r="1.2" fill="#1a1a1a" />
        <circle cx="38" cy="25" r="1.3" fill="#e7a97f" />
        {/* hat */}
        <path d="M26 18 C 28 8, 48 6, 54 18 Z" fill="#d83f3f" />
        <path d="M54 18 L66 28 L50 24 Z" fill="#d83f3f" />
        <rect x="26" y="16" width="28" height="5" rx="2.5" fill="#f5efe6" />
        <circle cx="66" cy="28" r="4" fill="#f5efe6" />
        {/* arm */}
        <path d="M50 38 C 58 36, 64 38, 68 44" stroke="#d83f3f" strokeWidth="5" strokeLinecap="round" />
        <circle cx="69" cy="45" r="3" fill="#f2c9a5" />
      </g>
    </svg>
  )
}

export function SantaFlyby() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 -z-10 overflow-hidden opacity-60">
      <motion.div
        className="w-[120px] sm:w-[180px]"
        initial={{ x: '-35vw' }}
        animate={{ x: '110vw' }}
        transition={{ duration: 18, repeat: Infinity, ease: 'linear', delay: 30, repeatDelay: 30 }}
      >
        <motion.div animate={{ y: [0, -8, 0, 6, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}>
          <SantaSleigh className="h-auto w-full drop-shadow-[0_8px_18px_rgba(0,0,0,0.35)]" />
        </motion.div>
      </motion.div>
    </div>
  )
}
