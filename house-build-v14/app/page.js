'use client'
import { useEffect, useState, useCallback, useRef } from 'react'
import { sb } from '../lib/supabase'
import { parse, TA } from '../lib/parse'
const Ic = ({ n, s = 26 }) => <img src={`/icons/${n}.png`} width={s} height={s} alt="" style={{ display: 'block' }} />
const words = (n, u) => { n = Number(n); const [a, b, c] = u === 'ta' ? ['கோடி', 'லட்சம்', 'ஆயிரம்'] : ['crore', 'lakh', 'thousand']; return n >= 1e7 ? +(n / 1e7).toFixed(2) + ' ' + a : n >= 1e5 ? +(n / 1e5).toFixed(2) + ' ' + b : n >= 1e3 ? +(n / 1e3).toFixed(2) + ' ' + c : '' }
const inr = n => '₹' + Math.round(Number(n || 0)).toLocaleString('en-IN')
const iso = d => d.toLocaleDateString('en-CA')
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const clean = o => Object.fromEntries(Object.entries(o).filter(([, x]) => x !== '' && x != null && !Number.isNaN(x)))
const PCT = { Foundation: 12, Structure: 25, Brickwork: 10, Plumbing: 6, Electrical: 6, Plastering: 8, Flooring: 10, 'Doors & Windows': 9, Painting: 6, Finishing: 8 }
const RANGES = [['today', 'Today'], ['yest', 'Yesterday'], ['7', '7 days'], ['30', '30 days'], ['month', 'This month'], ['last', 'Last month'], ['all', 'All'], ['custom', 'Custom']]
const L = {
  en: { home: 'Home', spend: 'Spend', tasks: 'Tasks', more: 'More', spent: 'Spent', left: 'Left', attn: 'Needs attention', where: 'Where the money went', next: 'Next tasks', speak: 'Tap and speak', save: 'Save', budget: 'Budget', rem: 'Reminders', title: 'My House', cmp: 'Compare to previous period' },
  ta: { home: 'முகப்பு', spend: 'செலவு', tasks: 'வேலைகள்', more: 'மேலும்', spent: 'செலவானது', left: 'மீதம்', attn: 'கவனிக்க', where: 'பணம் எங்கே போனது', next: 'அடுத்த வேலைகள்', speak: 'தட்டி பேசுங்கள்', save: 'சேமி', budget: 'பட்ஜெட்', rem: 'நினைவூட்டல்', title: 'என் வீடு', cmp: 'முந்தைய காலத்துடன் ஒப்பிடு' },
}
function span(k, c) {
  const t = new Date(); t.setHours(0, 0, 0, 0)
  if (k === 'today') return [t, t]
  if (k === 'yest') { const y = addD(t, -1); return [y, y] }
  if (k === '7') return [addD(t, -6), t]
  if (k === '30') return [addD(t, -29), t]
  if (k === 'month') return [new Date(t.getFullYear(), t.getMonth(), 1), t]
  if (k === 'last') return [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)]
  if (k === 'custom' && c.from && c.to) return [new Date(c.from), new Date(c.to)]
  return null
}
function Tx({ text }) {
  const [o, setO] = useState(''), [b, setB] = useState(false)
  const go = async () => {
    if (o) return setO('')
    setB(true)
    try { const r = await (await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + (TA.test(text) ? 'ta|en' : 'en|ta'))).json(); setO(r.responseData.translatedText) } catch { setO('(translate failed)') }
    setB(false)
  }
  return <span><button className="g" onClick={go}>{b ? '…' : 'Translate'}</button>{o && <div className="tr">{o}</div>}</span>
}
function Add({ t, f, done }) {
  const [v, setV] = useState({})
  return <form className="frm" onSubmit={async e => { e.preventDefault(); const fm = e.target; const { error } = await sb.from(t).insert(clean(v)); if (error) alert(error.message); else { setV({}); fm.reset(); done() } }}>
    {f.map(([k, l, ty, o]) => ty === 'sel' ? <select key={k} onChange={e => setV({ ...v, [k]: e.target.value })}>{o.map(x => <option key={x}>{x}</option>)}</select>
      : <input key={k} placeholder={l} type={ty || 'text'} step="any" onChange={e => setV({ ...v, [k]: e.target.value })} />)}<button className="dark">+</button></form>
}
const sm = p => p.type === 'combo' ? `${p.topic} · ${inr(p.amount)} spent${p.existing ? '' : ' · task added'}${p.done ? ' · done' : ''}` : p.type === 'task' ? `Task added: ${p.title} (${p.due})` : p.type === 'expense' ? `${inr(p.amount)} saved${p.stage ? ' · ' + p.stage : ''}` : p.type === 'part' ? `Part added: ${p.name}` : `Budget +${inr(p.amount)}`
function Sheet({ stages, tasks, ui, onClose, onSave }) {
  const [lang, setLang] = useState('ta'), [txt, setTxt] = useState(''), [on, setOn] = useState(false), [img, setImg] = useState(null), [ed, setEd] = useState({}), [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), rec = useRef(), tx = useRef(''), tm = useRef(), cf = useRef([]), auto = useRef(true), [ok, setOk] = useState(''), [st, setSt] = useState('')
  useEffect(() => setEd({}), [txt])
  const p = txt.trim() ? parse(txt, stages, tasks) : null, f = p && { ...p, ...ed }, set = o => setEd({ ...ed, ...o })
  const sv = useRef(false)
  const autoSave = async s => {
    if (sv.current || !auto.current || !s || !s.trim()) return
    const p = parse(s, stages, tasks)
    if (p.type === 'ask') return
    if (p.type === 'expense' && !(Number(p.amount) > 0)) return setSt('Amount not heard. Check the text and tap Save.')
    sv.current = true; setBusy(true)
    const ok = await onSave(p, null)
    if (ok === false) { sv.current = false; setBusy(false); return setSt('Could not save. Check the text and tap Save.') }
    setOk(sm(p)); setTimeout(onClose, 2500)
  }
  const MSG = { 'not-allowed': 'Microphone is blocked. Allow the microphone for this site in the browser settings, then try again.', 'service-not-allowed': 'Microphone is blocked. Allow the microphone for this site in the browser settings.', 'audio-capture': 'No microphone found on this device.', network: 'Voice needs internet. Check your connection.', 'language-not-supported': 'This language is not supported for voice here. Switch the language chip and try again.' }
  const listen = () => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!R) return alert('Voice needs Chrome or Edge (not Brave). You can type instead.')
    if (on) { clearTimeout(tm.current); return rec.current?.stop() }
    tx.current = ''; sv.current = false; cf.current = []; setTxt(''); setOk(''); setSt('')
    const r = new R(), fs = []
    r.lang = lang === 'ta' ? 'ta-IN' : 'en-IN'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1
    const arm = ms => { clearTimeout(tm.current); tm.current = setTimeout(() => { try { r.stop() } catch {} }, ms) }
    r.onresult = e => {
      let it = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const x = e.results[i], q = x[0].transcript.trim()
        if (x.isFinal) { const l = fs[fs.length - 1]; if (l && q.startsWith(l)) fs[fs.length - 1] = q; else fs.push(q); if (x[0].confidence > 0) cf.current.push(x[0].confidence) } else it = q
      }
      const l = fs[fs.length - 1]
      tx.current = (it && l && it.startsWith(l) ? [...fs.slice(0, -1), it] : [...fs, it]).filter(Boolean).join(' ')
      setTxt(tx.current); arm(3000)
    }
    r.onend = () => {
      clearTimeout(tm.current); setOn(false)
      const c = cf.current
      if (c.length && c.reduce((a, b) => a + b, 0) / c.length < 0.55) return setSt('Not sure I heard that right. Please check the text and tap Save.')
      autoSave(tx.current)
    }
    r.onerror = e => { clearTimeout(tm.current); setOn(false); if (e.error === 'no-speech') setSt('Did not hear anything. Tap the mic and speak.'); else if (e.error !== 'aborted') setSt(MSG[e.error] || 'Voice error: ' + e.error) }
    arm(8000); rec.current = r; setOn(true); r.start()
  }

  const trySave = async () => {
    if (f.type === 'expense' && !(Number(f.amount) > 0)) return setSt('Enter the amount first.')
    if (f.type === 'expense' && !img && !ask) return setAsk(true)
    setBusy(true); const ok = await onSave(f, img)
    if (ok === false) return setBusy(false)
    onClose()
  }
  return <div className="ov" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}>
    <div className="row"><button className={'chip ' + (lang === 'ta' ? 'on' : '')} onClick={() => setLang('ta')}>தமிழ்</button><button className={'chip ' + (lang === 'en' ? 'on' : '')} onClick={() => setLang('en')}>English</button></div>
    <button className={'mic ' + (on ? 'rec' : '')} onClick={listen}><Ic n="mic" s={46} /></button>
    <div className="sub" style={{ textAlign: 'center' }}>{on ? 'Listening… speak now' : st}</div>
    {ok && <div className="pv" style={{ background: '#e6f7ec' }}><b>✓ {ok}</b></div>}
    <label className="sw"><input type="checkbox" defaultChecked onChange={e => { auto.current = e.target.checked }} />Auto-save voice</label>
    <textarea value={txt} onChange={e => setTxt(e.target.value)} placeholder={lang === 'ta' ? 'பேசுங்கள் அல்லது தட்டச்சு செய்யுங்கள்… (எ.கா: 20 மூட்டை சிமெண்ட் 8000 கொடுத்தேன்)' : 'Speak or type… (e.g. paid 8000 for 20 bags cement)'} />
    {f && <div className="pv">
      <div className="row"><button className={'chip ' + (f.type === 'expense' ? 'on' : '')} onClick={() => set({ type: 'expense', item: f.item || f.title || f.name || txt, date: f.date || f.due || iso(new Date()), kind: f.kind || 'material' })}><Ic n="spend" s={18} /> Expense</button><button className={'chip ' + (f.type === 'task' ? 'on' : '')} onClick={() => set({ type: 'task', title: f.title || f.item || f.name || txt, due: f.due || f.date || iso(new Date()) })}><Ic n="task" s={18} /> Task</button><button className={'chip ' + (f.type === 'part' ? 'on' : '')} onClick={() => set({ type: 'part', name: f.name || '', mode: f.mode || 'spent', amount: f.amount })}>New part</button><button className={'chip ' + (f.type === 'extend' ? 'on' : '')} onClick={() => set({ type: 'extend', amount: f.amount })}>Extend budget</button></div>
      {f.type === 'combo' ? <>
        <input style={{ width: '100%' }} value={f.topic || ''} onChange={e => set({ topic: e.target.value })} />
        <div className="row"><input type="number" style={{ width: 130 }} placeholder="₹ Spent" value={f.amount ?? ''} onChange={e => set({ amount: e.target.value })} />
          <label className="sw"><input type="checkbox" checked={!!f.done} onChange={e => set({ done: e.target.checked })} />Work done</label></div>
        <div className="sub" style={{ marginBottom: 8 }}>{f.existing ? `"${f.existing.title}" is already in Tasks${f.done ? ' and will be ticked done' : ''}.` : 'A new task will be added.'} {stages.includes(f.topic) ? '' : `New part "${f.topic}" will be added in More.`}</div>
      </> : f.type === 'ask' ? <>
        <div className="sub" style={{ marginBottom: 8 }}>"{f.task.title}" is already in your Tasks (due {f.task.due}). Is it finished? Tap Mark done, or press Task above to add it as a new one.</div>
      </> : f.type === 'part' ? <>
        <input style={{ width: '100%' }} placeholder="Part name" value={f.name || ''} onChange={e => set({ name: e.target.value })} />
        <div className="row"><input type="number" style={{ width: 130 }} placeholder="₹ Amount" value={f.amount ?? ''} onChange={e => set({ amount: e.target.value })} />
          <select value={f.mode} onChange={e => set({ mode: e.target.value })}><option value="spent">Spent (reduces budget)</option><option value="plan">Plan only</option></select>
          <label className="sw"><input type="checkbox" checked={!!f.extend} onChange={e => set({ extend: e.target.checked })} />Extend budget</label></div>
        {Number(f.amount) > 0 && <div style={{ margin: '4px 2px 8px' }}><b>{inr(f.amount)}</b> <span className="sub">{words(f.amount, ui)}</span></div>}
      </> : f.type === 'extend' ? <>
        <div className="row"><input type="number" style={{ width: 160 }} placeholder="₹ Add to budget" value={f.amount ?? ''} onChange={e => set({ amount: e.target.value })} /></div>
        {Number(f.amount) > 0 && <div style={{ margin: '4px 2px 8px' }}><b>+{inr(f.amount)}</b> <span className="sub">{words(f.amount, ui)}</span></div>}
      </> : f.type === 'expense' ? <>
        <input style={{ width: '100%' }} value={f.item || ''} onChange={e => set({ item: e.target.value })} />
        <div className="row"><input type="number" style={{ width: 130 }} placeholder="₹ Amount" value={f.amount ?? ''} onChange={e => set({ amount: e.target.value })} />
          <select value={f.kind} onChange={e => set({ kind: e.target.value })}>{['material', 'labour', 'transport', 'other'].map(x => <option key={x}>{x}</option>)}</select>
          <select value={f.stage || ''} onChange={e => set({ stage: e.target.value })}><option value="">Stage</option>{[...stages, 'Other', ...(f.stage && f.stage !== 'Other' && !stages.includes(f.stage) ? [f.stage] : [])].map(x => <option key={x}>{x}</option>)}</select>
          <input type="date" value={f.date} onChange={e => set({ date: e.target.value })} /><input placeholder="Vendor" value={f.vendor || ''} onChange={e => set({ vendor: e.target.value })} /></div>
        {Number(f.amount) > 0 && <div style={{ margin: '4px 2px 8px' }}><b>{inr(f.amount)}</b> <span className="sub">{words(f.amount, ui)}</span></div>}
        <label className="chip" style={{ display: 'inline-flex', ...(ask && !img ? { borderColor: '#0b72ff', background: '#e8f1ff' } : {}) }}>{img ? img.name.slice(0, 18) : 'Add photo'}<input type="file" accept="image/*" hidden onChange={e => setImg(e.target.files[0])} /></label>
      </> : <>
        <input style={{ width: '100%' }} value={f.title || ''} onChange={e => set({ title: e.target.value })} />
        <input type="date" value={f.due || ''} onChange={e => set({ due: e.target.value })} />
      </>}
      {ask && !img && f.type === 'expense' && <div className="sub" style={{ marginTop: 8 }}>{ui === 'ta' ? 'இதற்கு பில் அல்லது புகைப்படம் உள்ளதா? மேலே சேர்க்கலாம், இல்லையென்றால் பரவாயில்லை.' : 'Any bill or photo for this? Add it above, or save without.'}</div>}
      <div className="row"><button className="dark" disabled={busy} onClick={trySave}>{ask && !img && f.type === 'expense' ? (ui === 'ta' ? 'பில் இல்லாமல் சேமி' : 'Save without bill') : f.type === 'ask' ? 'Mark done' : L[ui].save}</button></div>
    </div>}
  </div></div>
}

export default function Home() {
  const [ui, setUi] = useState('en'), [tab, setTab] = useState('home'), [rk, setRk] = useState('today'), [cr, setCr] = useState({}), [cmp, setCmp] = useState(true), [open, setOpen] = useState(false)
  const [d, setD] = useState({ stages: [], expenses: [], tasks: [], contacts: [], loan: 0 })
  const t = L[ui]
  const load = useCallback(async () => {
    const g = async (n, o, a) => (await sb.from(n).select('*').order(o, { ascending: a })).data || []
    const st = (await sb.from('settings').select('*')).data || []
    setD({ loan: Number((st.find(x => x.key === 'loan') || {}).value || 0), stages: await g('stages', 'sort', true), expenses: await g('expenses', 'date', false), tasks: await g('tasks', 'due', true), contacts: await g('contacts', 'id', true) })
  }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => { navigator.serviceWorker?.register('/sw.js').catch(() => {}) }, [])
  const del = async (n, id) => { if (confirm('Delete?')) { await sb.from(n).delete().eq('id', id); load() } }
  const setLoan = async v => { const r = await sb.from('settings').upsert({ key: 'loan', value: v }, { onConflict: 'key' }); if (r.error) { alert(r.error.message); return false } return true }
  const autoSplit = async () => {
    const v = Number(document.getElementById('loan').value); if (!(v > 0)) return alert('Enter loan / total budget')
    if (!(await setLoan(v))) return
    const kn = d.stages.filter(s => PCT[s.name]), cu = d.stages.filter(s => !PCT[s.name])
    const rest = Math.max(v - cu.reduce((a, s) => a + Number(s.budget || 0), 0), 0), tp = kn.reduce((a, s) => a + PCT[s.name], 0) || 1
    for (const s of kn) await sb.from('stages').update({ budget: Math.round(rest * PCT[s.name] / tp / 100) * 100 }).eq('id', s.id)
    load()
  }
  const save = async (f, img) => {
    let ok = true
    const chk = r => { if (r && r.error) { alert(r.error.message); ok = false } return r }
    const nm0 = n => (d.stages.find(s => s.name.toLowerCase() === String(n).trim().toLowerCase()) || {}).name || String(n).trim()
    const base = () => d.loan > 0 ? d.loan : d.stages.reduce((a, s) => a + Number(s.budget || 0), 0)
    if (f.type === 'ask') { chk(await sb.from('tasks').update({ done: true }).eq('id', f.task.id)); load(); return ok }
    if (f.type === 'combo') {
      const nm = nm0(f.topic || ''), amt = Number(f.amount) || 0, td = iso(new Date()); if (!nm) return false
      if (!d.stages.some(s => s.name === nm)) chk(await sb.from('stages').insert({ name: nm, budget: 0, sort: d.stages.length + 1 }))
      if (amt > 0) chk(await sb.from('expenses').insert(clean({ date: td, stage: nm, kind: f.kind || 'labour', item: nm, note: f.note, amount: amt })))
      if (f.existing) { if (f.done) chk(await sb.from('tasks').update({ done: true }).eq('id', f.existing.id)) }
      else chk(await sb.from('tasks').insert({ title: nm, stage: nm, due: td, done: !!f.done }))
      load(); return ok
    }
    if (f.type === 'extend') {
      const a = Number(f.amount) || 0; if (!(a > 0)) return false
      ok = await setLoan(base() + a); load(); return ok
    }
    if (f.type === 'part') {
      const nm = nm0(f.name || ''), amt = Number(f.amount) || 0; if (!nm) return false
      if (!d.stages.some(s => s.name === nm)) chk(await sb.from('stages').insert({ name: nm, budget: f.mode === 'plan' ? amt : 0, sort: d.stages.length + 1 }))
      else if (f.mode === 'plan') chk(await sb.from('stages').update({ budget: amt }).eq('name', nm))
      if (f.mode === 'spent' && amt > 0) chk(await sb.from('expenses').insert(clean({ date: iso(new Date()), stage: nm, kind: 'material', item: nm, amount: amt })))
      if (f.extend && amt > 0 && !(await setLoan(base() + amt))) ok = false
      load(); return ok
    }
    if (f.type === 'task') chk(await sb.from('tasks').insert(clean({ title: f.title, stage: f.stage, due: f.due })))
    else {
      if (!(Number(f.amount) > 0)) { alert('Enter the amount'); return false }
      const stg = f.stage && f.stage !== 'Other' ? nm0(f.stage) : f.stage
      if (stg && stg !== 'Other' && !d.stages.some(s => s.name === stg)) chk(await sb.from('stages').insert({ name: stg, budget: 0, sort: d.stages.length + 1 }))
      let image_url
      if (img) { const p = Date.now() + '_' + img.name.replace(/\W/g, '_'); const u = await sb.storage.from('bills').upload(p, img); if (u.error) alert(u.error.message); else image_url = sb.storage.from('bills').getPublicUrl(p).data.publicUrl }
      chk(await sb.from('expenses').insert(clean({ date: f.date, stage: stg, kind: f.kind, item: f.item, vendor: f.vendor, qty: f.qty, amount: Number(f.amount), image_url })))
    }
    load(); return ok
  }
  const sn = d.stages.map(s => s.name), sum = a => a.reduce((x, e) => x + Number(e.amount || 0), 0)
  const sp = span(rk, cr), inR = (e, a) => !a || (e.date >= iso(a[0]) && e.date <= iso(a[1]))
  const days = sp ? Math.round((sp[1] - sp[0]) / 864e5) + 1 : 0, pv = sp && [addD(sp[0], -days), addD(sp[0], -1)]
  const cur = d.expenses.filter(e => inR(e, sp)), cs = sum(cur), ps = pv ? sum(d.expenses.filter(e => inR(e, pv))) : 0
  const tot = sum(d.expenses.filter(e => e.stage !== 'Other')), oth = sum(d.expenses) - tot, sumB = d.stages.reduce((a, s) => a + Number(s.budget || 0), 0), bud = d.loan > 0 ? d.loan : sumB, pct = bud > 0 ? Math.round(100 * tot / bud) : 0
  const delta = pv && ps > 0 ? Math.round(100 * (cs - ps) / ps) : null
  const byStage = {}; cur.forEach(e => byStage[e.stage || 'Other'] = (byStage[e.stage || 'Other'] || 0) + Number(e.amount || 0))
  const top = Object.entries(byStage).sort((a, b) => b[1] - a[1]).slice(0, 4), mx = top[0]?.[1] || 1
  const spentBy = {}; d.expenses.forEach(e => spentBy[e.stage] = (spentBy[e.stage] || 0) + Number(e.amount || 0))
  const flags = [], seen = {}
  d.expenses.forEach(e => {
    const k = [e.date, (e.item || '').toLowerCase(), e.amount].join('|'); if (seen[k]) flags.push(`Possible duplicate: ${e.item} ${inr(e.amount)}`); seen[k] = 1
    if (!e.image_url && e.kind === 'material' && e.amount >= 5000) flags.push(`No photo: ${e.item} ${inr(e.amount)}`)
  })
  d.stages.forEach(s => s.budget > 0 && (spentBy[s.name] || 0) > s.budget && flags.push(`Over budget: ${s.name}`))
  const today = iso(new Date()), openT = d.tasks.filter(x => !x.done)
  const say = () => {
    const s = ui === 'ta' ? `இதுவரை ${inr(tot)} செலவானது. மீதம் ${inr(bud - tot)}. ${openT.length} வேலைகள் உள்ளன.` : `You have spent ${inr(tot)}. ${inr(bud - tot)} is left. ${openT.length} tasks are pending.`
    const u = new SpeechSynthesisUtterance(s); u.lang = ui === 'ta' ? 'ta-IN' : 'en-IN'; speechSynthesis.cancel(); speechSynthesis.speak(u)
  }
  const Task = x => <div className="it" key={x.id}>
    <input type="checkbox" checked={x.done} onChange={async e => { await sb.from('tasks').update({ done: e.target.checked }).eq('id', x.id); load() }} />
    <div className="mid"><b style={{ textDecoration: x.done ? 'line-through' : '' }}>{x.title}</b><Tx text={x.title} /><small style={{ color: !x.done && x.due < today ? '#d33' : '' }}>{x.due}{x.stage ? ' · ' + x.stage : ''}</small></div>
    <button className="x" onClick={() => del('tasks', x.id)}>✕</button></div>

  return <div className="app">
    <header><h1>{{ home: t.home, spend: t.spend, tasks: t.tasks, more: t.more }[tab]}</h1><div className="row"><button className="pill" onClick={() => setUi(ui === 'ta' ? 'en' : 'ta')}>{ui === 'ta' ? 'English' : 'தமிழ்'}</button><button className="pill" onClick={say}><Ic n="speaker" s={24} /></button></div></header>

    {(tab === 'home' || tab === 'spend') && <>
      <div className="rng">{RANGES.map(([k, l]) => <button key={k} className={'chip ' + (rk === k ? 'on' : '')} onClick={() => setRk(k)}>{l}</button>)}</div>
      {rk === 'custom' && <div className="row"><input type="date" onChange={e => setCr({ ...cr, from: e.target.value })} /><input type="date" onChange={e => setCr({ ...cr, to: e.target.value })} /></div>}
      {sp && <label className="sw"><input type="checkbox" checked={cmp} onChange={e => setCmp(e.target.checked)} />{t.cmp} <span className="sub">{iso(pv[0])} – {iso(pv[1])}</span></label>}
    </>}

    {tab === 'home' && <>
      <div className="card"><div className="sub">{t.spent}</div>
        <div className="big">{inr(cs)}{cmp && delta !== null && <span className={'badge ' + (delta > 0 ? 'up' : 'dn')}>{delta > 0 ? '▲' : '▼'} {Math.abs(delta)}%</span>}</div>
        <div className="sub" style={{ marginTop: 10 }}>{inr(tot)} / {inr(bud)} · {t.left} {inr(bud - tot)}{oth > 0 && ' · Other ' + inr(oth)}</div>
        <div className="bar"><i style={{ width: Math.min(pct, 100) + '%', background: pct >= 100 ? '#d33' : pct >= 80 ? '#e90' : '#2a7' }} /></div></div>
      {flags.length > 0 && <div className="card"><h3>{t.attn}</h3>{flags.slice(0, 3).map((f, i) => <div className="flag" key={i}>{f}</div>)}{flags.length > 3 && <div className="sub">+{flags.length - 3} more</div>}</div>}
      {top.length > 0 && <div className="card"><h3>{t.where}</h3>{top.map(([k, v]) => <div key={k} style={{ marginBottom: 10 }}><div className="row" style={{ justifyContent: 'space-between', margin: 0 }}><span>{k}</span><b>{inr(v)}</b></div><div className="bar"><i style={{ width: 100 * v / mx + '%', background: '#0b72ff' }} /></div></div>)}</div>}
      {new Date().getHours() >= 18 && openT.some(x => x.due <= today) && <div className="card"><h3>{ui === 'ta' ? 'மாலை நினைவூட்டல்' : 'Evening check-in'}</h3><div className="sub">{ui === 'ta' ? 'இன்றைய வேலைகள் முடிந்ததா? முடிந்ததை டிக் செய்யுங்கள், மீதியை நாளைக்கு மாற்றலாம். நீங்கள் சிறப்பாக செய்கிறீர்கள்!' : 'How did today go? Tick off what is done, and move the rest to tomorrow. You are doing great!'}</div>{openT.filter(x => x.due <= today).slice(0, 5).map(Task)}</div>}
      <div className="card"><h3>{t.next}</h3>{openT.slice(0, 4).map(Task)}{!openT.length && <div className="sub">—</div>}</div>
    </>}

    {tab === 'spend' && <div className="card">{cur.map(e => <div className="it" key={e.id}>
      {e.image_url ? <a href={e.image_url} target="_blank"><img className="th" src={e.image_url} /></a> : <div className="th"><Ic n="spend" s={28} /></div>}
      <div className="mid"><b>{e.item}</b><Tx text={e.item} /><small>{e.stage || e.kind} · {e.date}</small></div>
      <div className="amt">{inr(e.amount)}<button className="x" onClick={() => del('expenses', e.id)}>✕</button></div></div>)}{!cur.length && <div className="sub">—</div>}</div>}

    {tab === 'tasks' && <div className="card">{d.tasks.map(Task)}{!d.tasks.length && <div className="sub">—</div>}</div>}

    {tab === 'more' && <>
      <div className="card"><h3>{t.budget}</h3>
        <div className="row"><input id="loan" key={d.loan} type="number" style={{ width: 170 }} placeholder="Loan / total budget" defaultValue={d.loan || ''} /><button className="dark" onClick={autoSplit}>Auto-split</button></div>
        {d.stages.map(s => <div className="it" key={s.id}><div className="mid"><b>{s.name}</b><small>{PCT[s.name] ? PCT[s.name] + '% · ' : ''}{inr(spentBy[s.name] || 0)} / {inr(s.budget)}</small></div><input type="number" style={{ width: 120 }} defaultValue={s.budget} key={s.budget} onBlur={async e => { await sb.from('stages').update({ budget: +e.target.value }).eq('id', s.id); load() }} />{!PCT[s.name] && <button className="x" onClick={() => del('stages', s.id)}>✕</button>}</div>)}
        <Add t="stages" f={[['name', 'New stage'], ['budget', 'Budget', 'number']]} done={load} /></div>
      <div className="card"><h3>{t.rem}</h3><div className="sub">Phone with country code (919876543210). Key = CallMeBot apikey.</div>
        {d.contacts.map(c => <div className="it" key={c.id}><div className="mid"><b>{c.name}</b><small>{c.phone} {c.email} · {c.lang}</small></div><button className="x" onClick={() => del('contacts', c.id)}>✕</button></div>)}
        <Add t="contacts" f={[['name', 'Name'], ['phone', 'Phone'], ['wa_key', 'CallMeBot key'], ['email', 'Email', 'email'], ['lang', 'Language', 'sel', ['both', 'en', 'ta']]]} done={load} /></div>
    </>}

    <button className="fab" onClick={() => setOpen(true)} title={t.speak}><Ic n="mic" s={36} /></button>
    <nav className="nav">{[['home', 'home', t.home], ['spend', 'spend', t.spend], ['tasks', 'task', t.tasks], ['more', 'more', t.more]].map(([k, i, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Ic n={i} />{l}</button>)}</nav>
    {open && <Sheet stages={sn} tasks={openT} ui={ui} onClose={() => setOpen(false)} onSave={save} />}
  </div>
}
