-- Replace YOUR_REF and YOUR_ANON_KEY, then run. 02:30 UTC = 08:00 IST daily.
create extension if not exists pg_cron; create extension if not exists pg_net;
select cron.schedule('house-remind','30 2 * * *',$$select net.http_post(url:='https://YOUR_REF.supabase.co/functions/v1/remind',headers:='{"Authorization":"Bearer YOUR_ANON_KEY"}'::jsonb)$$);
