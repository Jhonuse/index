import { createClient } from 'npm:@supabase/supabase-js@2'
Deno.serve(async () => {
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const ist = Date.now() + 5.5 * 3600e3
  const today = new Date(ist).toISOString().slice(0, 10), soon = new Date(ist + 2 * 864e5).toISOString().slice(0, 10)
  const [{ data: tasks }, { data: cs }, { data: st }, { data: ex }] = await Promise.all([
    sb.from('tasks').select('*').eq('done', false).lte('due', soon).order('due'),
    sb.from('contacts').select('*'), sb.from('stages').select('*'), sb.from('expenses').select('stage,amount')])
  const spent: Record<string, number> = {}; (ex || []).forEach((e: any) => spent[e.stage] = (spent[e.stage] || 0) + Number(e.amount || 0))
  const al = (st || []).filter((s: any) => s.budget > 0 && (spent[s.name] || 0) >= 0.8 * s.budget).map((s: any) => ({ n: s.name, p: Math.round(100 * (spent[s.name] || 0) / s.budget) }))
  const T = tasks || []
  if (!T.length && !al.length) return new Response('nothing to send')
  const line = (t: any, od: string) => `${t.due < today ? od : '•'} ${t.title} (${t.due})${t.details ? ' - ' + t.details : ''}`
  const en = ['🏠 House build reminder', ...T.map((t: any) => line(t, '⚠ OVERDUE')), ...al.map((a: any) => `💰 ${a.n}: ${a.p}% of budget used`)].join('\n')
  const ta = ['🏠 வீடு கட்டுமான நினைவூட்டல்', ...T.map((t: any) => line(t, '⚠ தாமதம்')), ...al.map((a: any) => `💰 ${a.n}: பட்ஜெட்டில் ${a.p}% செலவானது`)].join('\n')
  const rk = Deno.env.get('RESEND_API_KEY'), out: string[] = []
  for (const c of cs || []) {
    const msg = c.lang === 'en' ? en : c.lang === 'ta' ? ta : en + '\n\n' + ta
    if (c.phone && c.wa_key) {
      const r = await fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent('+' + c.phone.replace(/\D/g, ''))}&text=${encodeURIComponent(msg)}&apikey=${c.wa_key}`)
      out.push(`wa ${c.name} ${r.status}`)
    }
    if (c.email && rk) {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${rk}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: 'House Build <onboarding@resend.dev>', to: [c.email], subject: 'House build reminder', text: msg }) })
      out.push(`mail ${c.name} ${r.status}`)
    }
  }
  return new Response(out.join('\n') || 'no contacts')
})
