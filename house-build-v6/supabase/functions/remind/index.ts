import { createClient } from 'npm:@supabase/supabase-js@2'
const QE = ['Small steps every day build the whole house. 🧱', 'You are closer to your dream home than yesterday. 🏡', 'One task at a time, you are doing great. 💪', 'Good planning today saves money tomorrow. ✨', 'Every brick counts. Keep going! 🙌']
const QT = ['தினமும் ஒரு சிறு அடி, வீடு எழும்பும். 🧱', 'நேற்றைவிட இன்று கனவு வீடு இன்னும் அருகில். 🏡', 'ஒவ்வொரு வேலையாக, நீங்கள் சிறப்பாக செய்கிறீர்கள். 💪', 'இன்றைய திட்டம், நாளைய சேமிப்பு. ✨', 'ஒவ்வொரு செங்கலும் முக்கியம். தொடருங்கள்! 🙌']
Deno.serve(async (req) => {
  const eve = new URL(req.url).searchParams.get('m') === 'eve'
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const ist = Date.now() + 5.5 * 3600e3, today = new Date(ist).toISOString().slice(0, 10), q = Math.floor(ist / 864e5) % QE.length
  const [{ data: tasks }, { data: cs }, { data: st }, { data: ex }] = await Promise.all([
    sb.from('tasks').select('*').eq('done', false).lte('due', today).order('due'),
    sb.from('contacts').select('*'), sb.from('stages').select('*'), sb.from('expenses').select('stage,amount')])
  const T = tasks || [], td = T.filter((t: any) => t.due === today), old = T.filter((t: any) => t.due < today)
  const spent: Record<string, number> = {}; (ex || []).forEach((e: any) => spent[e.stage] = (spent[e.stage] || 0) + Number(e.amount || 0))
  const al = (st || []).filter((s: any) => s.budget > 0 && (spent[s.name] || 0) >= 0.8 * s.budget).map((s: any) => ({ n: s.name, p: Math.round(100 * (spent[s.name] || 0) / s.budget) }))
  const li = (a: any[], d = false) => a.map((t: any) => `• ${t.title}${d ? ` (${t.due})` : ''}`).join('\n')
  const mk = (ta: boolean) => {
    const L = ta
      ? { gm: '🌞 காலை வணக்கம்! இன்றைய நாளை சிறப்பாக்குவோம்.', ev: '🌇 மாலை வணக்கம்! இன்று எப்படி போனது?', td: 'இன்றைய வேலைகள்:', od: 'முன்பு இருந்து தொடரும் வேலைகள் (நேரம் கிடைக்கும்போது முடிக்கலாம்):', op: 'இன்னும் மீதம் உள்ளவை:', tick: 'முடிந்ததை ஆப்பில் டிக் செய்யுங்கள். மீதியை நாளைக்கு மாற்றலாம், நீங்கள் சிறப்பாக செய்கிறீர்கள்.', ok: '🎉 இன்றைய வேலைகள் அனைத்தும் முடிந்தன. அருமை!', b: (a: any) => `💰 ${a.n}: திட்டத்தில் ${a.p}% ஆனது, ஒருமுறை பார்க்கலாம்.` }
      : { gm: '🌞 Good morning! Let\'s make today count.', ev: '🌇 Good evening! How did today go?', td: 'Today:', od: 'Carried over from before (finish when you can):', op: 'Still open:', tick: 'Tick off what is done in the app, and move the rest to tomorrow. You are doing great.', ok: '🎉 All of today\'s tasks are done. Wonderful work!', b: (a: any) => `💰 ${a.n} is at ${a.p}% of its plan, a good moment for a quick look.` }
    const Q = (ta ? QT : QE)[q]
    if (eve) return T.length ? [L.ev, L.op, li(T, true), '', L.tick, Q].join('\n') : [L.ev, L.ok, Q].join('\n')
    return [L.gm, td.length ? '\n' + L.td + '\n' + li(td) : '', old.length ? '\n' + L.od + '\n' + li(old, true) : '', al.length ? '\n' + al.map(L.b).join('\n') : '', '\n' + Q].filter(Boolean).join('\n')
  }
  if (!eve && !T.length && !al.length) return new Response('nothing to send')
  const en = mk(false), ta = mk(true), rk = Deno.env.get('RESEND_API_KEY'), out: string[] = []
  for (const c of cs || []) {
    const msg = c.lang === 'en' ? en : c.lang === 'ta' ? ta : en + '\n\n' + ta
    if (c.phone && c.wa_key) {
      const r = await fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent('+' + c.phone.replace(/\D/g, ''))}&text=${encodeURIComponent(msg)}&apikey=${c.wa_key}`)
      out.push(`wa ${c.name} ${r.status}`)
    }
    if (c.email && rk) {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${rk}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: 'House Build <onboarding@resend.dev>', to: [c.email], subject: eve ? 'Evening check-in' : 'Good morning', text: msg }) })
      out.push(`mail ${c.name} ${r.status}`)
    }
  }
  return new Response(out.join('\n') || 'no contacts')
})
