# LuckyGift

LuckyGift is a festive giveaway and random gift-draw web app where anyone can create their own giveaway, share a unique participation link, collect registrations, and run a fair random draw.

## Core flow

**Create account → Create giveaway → Add gifts → Generate unique link → Share on WhatsApp → People register themselves → Registration closes automatically → Randomly select winner → Randomly select gift → Announce winner → Share results**

## Tech stack

- **Frontend:** React + Vite + TypeScript
- **Styling:** Tailwind CSS (custom shadcn-style UI components)
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **Routing:** React Router
- **Backend / DB / Auth:** Supabase (PostgreSQL + Auth + RPC)
- **Hosting:** Vercel-ready

## Features

- Email/password authentication (sign up, login, logout, forgot/reset password)
- User profile
- Multi-step giveaway creation wizard
- Unique public giveaway link (`/join/:slug`)
- Public self-registration (name + WhatsApp number + optional email)
- Duplicate registration protection per giveaway (normalized phone number + DB unique constraint)
- Automatic registration closure by deadline (server-side validation in DB/RPC)
- Fair draw system:
  - **Step 1:** randomly select a winner
  - **Step 2:** randomly assign an available gift
  - Uses cryptographically secure server-side randomness (`pgcrypto.gen_random_bytes()` in PostgreSQL)
  - Transactional & idempotent (reruns do not create extra winners)
  - Audit data recorded in the `draws` table
- Demo draw mode (animation-only, does not affect real results)
- Organizer dashboard (stats, manage giveaways, copy/share link, participants, gifts, winners, CSV export)
- WhatsApp sharing via `wa.me` links
- Christmas / New Year visual themes + light/dark mode
- Responsive, mobile-friendly UI

## Project structure

```text
.
├── public/
├── supabase/
│   └── migrations/
│       └── 001_init.sql          # Database schema, RLS, RPC functions
├── src/
│   ├── components/
│   │   ├── layout/               # Navbar, Footer
│   │   └── ui/                   # Reusable UI primitives
│   ├── contexts/                 # Auth context
│   ├── lib/                      # Supabase client, API layer, utils, demo store
│   ├── pages/                    # App pages (routes)
│   ├── types/                    # TypeScript types
│   ├── App.tsx                   # Routes
│   ├── main.tsx                  # Entry point
│   └── index.css                 # Tailwind + custom styles
├── .env.example
├── package.json
└── README.md
```

## Getting started (local)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example env file:

```bash
cp .env.example .env
```

Fill in your Supabase values:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_SITE_URL=http://localhost:5173
```

> **Important:** Never expose the Supabase service role key in frontend code. Only use the anon key in the browser.

### 3. Set up Supabase

1. Create a Supabase project.
2. In the Supabase SQL Editor, run the migration:
   - `supabase/migrations/001_init.sql`
3. In **Authentication → Providers**, ensure Email is enabled.
4. (Recommended) Configure email confirmation and the Site URL / Redirect URLs:
   - Site URL: `http://localhost:5173` (local) / your production URL
   - Redirect URLs: `http://localhost:5173/login`, `http://localhost:5173/reset-password`, and your production equivalents

The SQL migration creates:
- tables: `profiles`, `giveaways`, `gifts`, `participants`, `draws`, `winners`
- indexes, foreign keys, unique constraints
- Row Level Security (RLS) policies
- a trigger to auto-create profiles on signup
- RPC functions:
  - `register_participant(...)` — server-side validation + deadline/duplicate/max checks
  - `perform_draw(...)` — secure, transactional, idempotent draw
  - `get_participant_count(...)` — safe public count

### 4. Run the app

```bash
npm run dev
```

Open http://localhost:5173.

## Demo mode (no Supabase credentials)

If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not set, the app runs in **local demo mode**:

- Data is stored in `localStorage` in your browser only.
- No data is sent to a remote server.
- The UI shows a demo-mode banner so this is explicit.
- The demo draw uses `crypto.getRandomValues()` (no `Math.random()` for the draw selection).

This is useful for local UI/flow testing. For real multi-user usage, configure Supabase.

## Security & fairness notes

- **RLS enabled** on all tables.
- **Organizer-only access** to participant contact details (phone/email). Public users cannot read the `participants` table.
- **Public registration** goes through the `register_participant` RPC (SECURITY DEFINER) which enforces:
  - giveaway is active
  - current time is within start/end window
  - max participants limit
  - duplicate phone protection (normalized phone + unique constraint)
- **Draw** goes through the `perform_draw` RPC (SECURITY DEFINER) which:
  - verifies the caller is the organizer
  - locks the giveaway row (transaction)
  - uses `gen_random_bytes()` (pgcrypto) for secure random ordering
  - assigns one gift unit per winner
  - prevents the same participant from winning twice (unique constraint + logic)
  - is idempotent (returns existing winners if already drawn)
  - records audit data
- **No service role key** in frontend code.
- Frontend also validates inputs, but the database/RPC is the source of truth.

## WhatsApp sharing

Sharing uses `https://wa.me/?text=...` links and can be opened on mobile or desktop.  
LuckyGift **does not** access WhatsApp contacts or send messages automatically.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import the project in Vercel.
3. Set environment variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SITE_URL` (your production URL, e.g. `https://luckygift.app`)
4. Build command: `npm run build`
5. Output directory: `dist`

The app uses client-side routing; Vercel will handle SPA routing automatically for Vite in most cases. If needed, add a rewrite rule to `index.html`.

## SQL migration

See: `supabase/migrations/001_init.sql`

## License

MIT (or your preferred license).
