# 7oba (حُوبا) — Web App, Milestone 2

Next.js 14 (App Router) + TypeScript + Tailwind + Supabase Auth.
Arabic (RTL, default) and English (LTR), light and dark, Calm Companion palette.

## Run
```bash
npm install
cp .env.example .env.local   # then add your Supabase URL and anon key
npm run dev                  # http://localhost:3000  (redirects to /ar)
```

## What works now
- Landing page, login and signup pages (AR/EN, light/dark)
- Real Supabase email + password auth, once the two env keys are set
- `/[lang]/app` is protected by middleware (redirects to login when signed out)
- Without keys the forms show a clear "not connected" message; nothing is faked

## Supabase setup
1. Create a project at supabase.com, copy Project URL and anon key into `.env.local`
2. Authentication > URL Configuration: add `http://localhost:3000/**` and your production URL
3. Authentication > Providers: Email is on by default; enable Google later if wanted

## Milestone 3: database + goals
1. Supabase > SQL Editor > run `supabase/migrations/0001_init.sql` (tables, per-user security, signup trigger)
2. Sign in, then in `/ar/app` you can add, edit and delete goals and steps, tick steps done, and set a goal's status
   (moving / paused / ready to restart); progress is computed from the steps

Every table has row level security, so each user only ever sees their own rows.

## Not built yet (next milestones)
Planner, companion (Gemini), recovery flow, Google Calendar.

## Support button
A "Contact support" link and the support email appear in the footer of each page and opens `/[lang]/contact`.
Messages are stored in `public.support_messages` (run `supabase/migrations/0002_support.sql`);
read them in Supabase > Table Editor. Optional: set `NEXT_PUBLIC_SUPPORT_WHATSAPP` (digits with country code) to show a WhatsApp button; support email defaults to 7oba4u@gmail.com (`NEXT_PUBLIC_SUPPORT_EMAIL` overrides).

## Milestone 4: welcome message + reminders
- Every visit to `/[lang]/app` shows a random encouraging message (10 per language, in `src/lib/i18n.ts`)
- Each step can have a reminder (bell icon): due time + lead time (at time / 10 min / 1 hour / 1 day)
- While the app is open: in-app alert + optional browser notification
- Calendar: "Add to Google Calendar" link and a downloadable `.ics` file (Apple Calendar, Outlook, and others)
- Run `supabase/migrations/0003_reminders.sql` first
- Supabase URL and public key now have built-in defaults (`src/lib/supabase/config.ts`); env vars override them

Not built: two-way Google Calendar sync (needs a Google OAuth client) and alerts while the app is closed (needs push or email).

## Milestone 5: companion (Gemini) + recovery
- `/[lang]/app/companion`: chat with the companion; history is stored per user (RLS) and can be cleared
- Recovery: every goal has a "Help me get back" button; the companion proposes 1 to 3 tiny restart steps,
  and nothing changes until the user presses "Add these steps"
- Run `supabase/migrations/0004_companion.sql`
- Set `GEMINI_API_KEY` (server-side only, never `NEXT_PUBLIC_`) in `.env.local` or in your host's environment variables;
  `GEMINI_MODEL` is optional (default `gemini-2.5-flash`)
- Without the key the UI says the companion is not enabled; no fake replies
- Limits: 30 companion requests per user per hour; the system prompt asks for care and a referral to trusted people
  or emergency services if the user mentions self-harm
- Privacy: messages, goal titles and step titles are sent to Google Gemini to produce replies

## Password reset and email confirmation
- `/[lang]/forgot` sends a reset link, `/[lang]/reset` sets the new password, `/[lang]/login` links to it
- Email links can go through `/[lang]/auth/confirm`, a page with a Continue button: mail scanners (Gmail) that
  pre-open links cannot use the token up. Paste the templates below into Supabase > Authentication > Email Templates
  (subject and body for "Confirm signup" and "Reset Password"); without them the default links still work through `/[lang]/auth/callback`
- Reset Password body link: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
- Confirm signup body link:  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup`
- Set Site URL (no `/ar` at the end) and add your site to Redirect URLs in Authentication > URL Configuration
