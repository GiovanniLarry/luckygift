import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { SantaFlyby } from '@/components/SantaFlyby'
import { ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
}

const stagger = { show: { transition: { staggerChildren: 0.1 } } }

function ChristmasTree({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 320" className={className} aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="treeG1" x1="110" y1="40" x2="110" y2="260" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2fb57a" />
          <stop offset="1" stopColor="#0f5a3e" />
        </linearGradient>
        <linearGradient id="treeG2" x1="110" y1="70" x2="110" y2="260" gradientUnits="userSpaceOnUse">
          <stop stopColor="#249a67" />
          <stop offset="1" stopColor="#0b4a33" />
        </linearGradient>
        <radialGradient id="starG" cx="0" cy="0" r="1" gradientTransform="translate(110 34) rotate(90) scale(18)">
          <stop stopColor="#ffe8a3" />
          <stop offset="1" stopColor="#f0b429" />
        </radialGradient>
        <filter id="glow" x="80" y="4" width="60" height="60" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <circle cx="110" cy="34" r="18" fill="#f0b429" fillOpacity="0.25" />
      <g filter="url(#glow)">
        <path d="M110 14l5.4 10.9 12.1 1.8-8.8 8.5 2.1 12-10.8-5.7-10.8 5.7 2.1-12-8.8-8.5 12.1-1.8L110 14z" fill="url(#starG)" />
      </g>
      <path d="M110 58L58 120h26L44 175h30L28 238h164l-46-63h30l-40-55h26L110 58z" fill="url(#treeG1)" />
      <path d="M110 78L70 126h18l-34 46h24l-34 52h132l-34-52h24l-34-46h18L110 78z" fill="url(#treeG2)" fillOpacity="0.55" />
      <path d="M72 140c14 10 28 14 38 14s24-4 38-14" stroke="#f7d47a" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.75" />
      <path d="M60 188c18 12 35 17 50 17s32-5 50-17" stroke="#f7d47a" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.75" />
      <path d="M46 232c22 13 42 18 64 18s42-5 64-18" stroke="#f7d47a" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.7" />
      <circle cx="90" cy="132" r="5.5" fill="#e86a5a" />
      <circle cx="132" cy="128" r="5.5" fill="#f0b429" />
      <circle cx="110" cy="156" r="5.5" fill="#7dd3fc" />
      <circle cx="78" cy="182" r="6" fill="#f0b429" />
      <circle cx="144" cy="182" r="6" fill="#e86a5a" />
      <circle cx="110" cy="204" r="6" fill="#f9c84a" />
      <circle cx="62" cy="224" r="6.5" fill="#7dd3fc" />
      <circle cx="158" cy="224" r="6.5" fill="#f0b429" />
      <circle cx="95" cy="228" r="5.5" fill="#e86a5a" />
      <circle cx="128" cy="236" r="5.5" fill="#a7f3d0" />
      <circle cx="100" cy="112" r="2.5" fill="#fff3bf" />
      <circle cx="122" cy="150" r="2.5" fill="#fff3bf" />
      <circle cx="86" cy="164" r="2.5" fill="#fff3bf" />
      <circle cx="136" cy="206" r="2.5" fill="#fff3bf" />
      <circle cx="76" cy="214" r="2.5" fill="#fff3bf" />
      <circle cx="150" cy="244" r="2.5" fill="#fff3bf" />
      <rect x="96" y="238" width="28" height="34" rx="4" fill="#8b5a2b" />
      <rect x="96" y="238" width="28" height="8" rx="2" fill="#a66a3a" fillOpacity="0.7" />
      <ellipse cx="110" cy="286" rx="56" ry="10" fill="#000" fillOpacity="0.18" />
      <ellipse cx="110" cy="282" rx="52" ry="8" fill="#f0b429" fillOpacity="0.12" />
    </svg>
  )
}

export default function LandingPage() {
  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="christmas-gradient dark:christmas-gradient relative flex min-h-screen items-center overflow-hidden pb-16 pt-10 sm:pb-20 sm:pt-16">
        <div className="absolute inset-0 festive-dots opacity-40 pointer-events-none" />
      <SantaFlyby />
        <div className="absolute top-20 left-[8%] h-40 w-40 rounded-full bg-gold-400/10 blur-3xl" />
        <div className="absolute top-10 right-[10%] h-56 w-56 rounded-full bg-emerald-300/10 blur-3xl" />

        {/* Big Christmas tree in the background */}
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center">
          <ChristmasTree className="h-[75vh] w-auto translate-y-6 opacity-25 drop-shadow-[0_30px_60px_rgba(0,0,0,0.45)] sm:h-[85vh] sm:opacity-30 lg:h-[95vh]" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#091510]/70 to-transparent" />

        <div className="container-page relative z-10">
          <div className="mx-auto flex max-w-4xl flex-col items-center justify-center py-10 text-center sm:py-16">
            <motion.div initial="hidden" animate="show" variants={stagger}>
              <motion.span variants={fadeUp} className="section-kicker bg-gold-400/15 text-gold-100 border-gold-300/30">
                <Sparkles className="h-3.5 w-3.5" /> The festive giveaway platform
              </motion.span>

              <motion.h1 variants={fadeUp} className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
                Give a Gift.
                <span className="block text-gold-300">Share the Joy.</span>
                <span className="block">Win a Surprise.</span>
              </motion.h1>
              <motion.p variants={fadeUp} className="mx-auto mt-6 max-w-2xl text-base leading-8 text-emerald-50/85 sm:text-lg">
                Create your own giveaway, invite your friends with a single link, and let LuckyGift run a fair, magical draw. Perfect for Christmas, New Year, birthdays, and every moment worth celebrating.
              </motion.p>
              <motion.div variants={fadeUp} className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link to="/join" className="btn-primary !px-8 !py-4 text-base">
                  Join my giveaway <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
              <motion.div variants={fadeUp} className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-emerald-50/80">
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-gold-300" /> Free to use</span>
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-gold-300" /> Fair random draw</span>
                <span className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-gold-300" /> Your own unique link</span>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  )
}
