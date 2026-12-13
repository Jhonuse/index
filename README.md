1. `npm i` ; copy `.env.example` to `.env.local` and fill Supabase URL + anon key ; `npm run dev`
2. Supabase SQL editor: run `supabase/schema.sql`
3. Sign up in the app, then Supabase > Auth > disable new signups
4. `supabase login && supabase link --project-ref REF && supabase functions deploy remind && supabase secrets set RESEND_API_KEY=xxx`
5. Edit + run `supabase/cron.sql`
6. Deploy: push to GitHub > import in Vercel > add the 2 env vars
7. WhatsApp: each person activates CallMeBot (callmebot.com) and adds the apikey in the Contacts tab
