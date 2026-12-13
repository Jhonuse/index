export const TA = /[\u0B80-\u0BFF]/
const iso = d => d.toLocaleDateString('en-CA')
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const W = Object.fromEntries(('one=1 two=2 three=3 four=4 five=5 six=6 seven=7 eight=8 nine=9 ten=10 eleven=11 twelve=12 fifteen=15 twenty=20 thirty=30 forty=40 fifty=50 sixty=60 seventy=70 eighty=80 ninety=90 irupathu=20 muppathu=30 naarpathu=40 ambathu=50 arupathu=60 irunooru=200 munnooru=300 naanooru=400 ainooru=500 aaranooru=600 ' +
  'ஒரு=1 ஒன்று=1 ஒன்றரை=1.5 இரண்டு=2 இரண்டரை=2.5 மூன்று=3 நான்கு=4 ஐந்து=5 ஆறு=6 ஏழு=7 எட்டு=8 ஒன்பது=9 பத்து=10 பதினொன்று=11 பன்னிரண்டு=12 பதிமூன்று=13 பதின்மூன்று=13 பதினான்கு=14 பதினைந்து=15 பதினாறு=16 பதினேழு=17 பதினெட்டு=18 பத்தொன்பது=19 ' +
  'இருபது=20 இருபத்து=20 இருபத்தி=20 முப்பது=30 முப்பத்து=30 முப்பத்தி=30 நாற்பது=40 நாற்பத்து=40 நாற்பத்தி=40 ஐம்பது=50 ஐம்பத்து=50 ஐம்பத்தி=50 அறுபது=60 எழுபது=70 எண்பது=80 தொண்ணூறு=90 ' +
  'இருநூறு=200 முன்னூறு=300 நானூறு=400 ஐநூறு=500 அறுநூறு=600 எழுநூறு=700 எண்ணூறு=800 தொள்ளாயிரம்=900').split(' ').map(x => x.split('=')).map(([k, v]) => [k, +v]))
const SANDHI = [['பத்தாயிரம்', 10], ['இருபதாயிரம்', 20], ['முப்பதாயிரம்', 30], ['நாற்பதாயிரம்', 40], ['ஐம்பதாயிரம்', 50], ['அறுபதாயிரம்', 60], ['எழுபதாயிரம்', 70], ['எண்பதாயிரம்', 80], ['தொண்ணூறாயிரம்', 90],
  ['இரண்டாயிரம்', 2], ['மூவாயிரம்', 3], ['நாலாயிரம்', 4], ['நான்காயிரம்', 4], ['ஐயாயிரம்', 5], ['ஆறாயிரம்', 6], ['ஏழாயிரம்', 7], ['எட்டாயிரம்', 8], ['ஒன்பதாயிரம்', 9]]
const mult = t => /^(crore|கோடி|கோடியே)$/i.test(t) ? 1e7 : /^(lakhs?|lacs?|laksham|latcham|லட்சம்|லட்சத்து|இலட்சம்|இலட்சத்து)$/i.test(t) ? 1e5 : /^(thousand|k|aayiram|ayiram|ஆயிரம்|ஆயிரத்து)$/i.test(t) ? 1e3 : /^(hundred|nooru|நூறு|நூற்று)$/i.test(t) ? 100 : 0
const kind = t => /^\d[\d,]*(\.\d+)?$/.test(t) ? 'd' : mult(t) ? 'm' : W[t.toLowerCase()] != null ? 'w' : ''
const UNIT = 'bags?|bag|மூட்டை|loads?|லோடு|units?|nos|pieces?|pcs|sheets?|days?|நாள்|kg|கிலோ|tons?|டன்|feet|ft|sqft|trips?|rods?|லாரி'
const unitRe = new RegExp('^(' + UNIT + ')', 'i')
const CUR_B = /^(₹|rs\.?|rupees?|ruba|rubai|rupa|rupai|roobai|ரூ|ரூபாய்)$/i, CUR_A = /^(₹|rs\.?|rupees?|ruba|rupa|roobai|ரூபாய்|ரூ|க்கு)/i
const DAYS = [[/\bsun(day)?\b|ஞாயிறு/i, 0], [/\bmon(day)?\b|திங்கள்/i, 1], [/\btue(s|sday)?\b|செவ்வாய்/i, 2], [/\bwed(nesday)?\b|புதன்/i, 3], [/\bthu(r|rs|rsday)?\b|வியாழன்/i, 4], [/\bfri(day)?\b|வெள்ளி/i, 5], [/\bsat(urday)?\b|சனி/i, 6]]
// [regex, kind, stage] first match wins. Add words here to teach it more.
const KW = [
  [/electrician|எலக்ட்ரீஷியன்/i, 'labour', 'Electrical'], [/plumber|பிளம்பர்/i, 'labour', 'Plumbing'],
  [/painter|பெயிண்டர்/i, 'labour', 'Painting'], [/tiler|tile work|டைல்ஸ் வேலை/i, 'labour', 'Flooring'],
  [/carpenter|தச்சர்/i, 'labour', 'Doors & Windows'],
  [/clean|sweep|debris|waste|sutham|suththam|சுத்தம்/i, 'labour', ''],
  [/jcb|excavat|digging|earth ?work|\bpit\b|trench|குழி|மண் வேலை/i, 'labour', 'Foundation'],
  [/bore ?well|borewell|போர்வெல்/i, 'material', ''],
  [/compound wall|\bgate\b|fence|கேட்/i, 'material', ''],
  [/architect|engineer fee|approval|permit|dtcp|registration|\bfees?\b/i, 'other', ''],
  [/labou?r|worker|mason|maistry|helper|wage|salary|கூலி|சித்தாள்|மேஸ்திரி|சம்பளம்|ஆள்/i, 'labour', ''],
  [/transport|lorry|truck|\bauto\b|freight|லாரி|ஆட்டோ/i, 'transport', ''],
  [/brick|செங்கல்/i, 'material', 'Brickwork'],
  [/ready ?mix|\brmc\b|cement|concrete|சிமெண்ட்|சிமென்ட்|சிமெண்டு/i, 'material', 'Structure'],
  [/m[- ]?sand|\bsand\b|மணல்|எம் சாண்ட்/i, 'material', 'Structure'],
  [/\btmt\b|steel|\brods?\b|binding wire|கம்பி|இரும்பு/i, 'material', 'Structure'],
  [/jelly|blue metal|aggregate|ஜல்லி/i, 'material', 'Structure'],
  [/foundation|footing|அடித்தளம்/i, 'material', 'Foundation'],
  [/plaster|பிளாஸ்டர்/i, 'material', 'Plastering'],
  [/pipe|\btap\b|plumb|\btank\b|sump|பைப்|குழாய்|தொட்டி/i, 'material', 'Plumbing'],
  [/wire|cable|switch|\bmcb\b|electric|\blights?\b|\bfans?\b|வயர்|சுவிட்ச்|மின்/i, 'material', 'Electrical'],
  [/tile|granite|marble|flooring|டைல்|கிரானைட்/i, 'material', 'Flooring'],
  [/paint|putty|primer|emulsion|பெயிண்ட்/i, 'material', 'Painting'],
  [/door|window|grill|plywood|teak|கதவு|ஜன்னல்/i, 'material', 'Doors & Windows'],
]
const PAST = /paid|bought|spent|gave|given|purchased|advance|கொடுத்த|வாங்கின|வாங்கிய|செலவு|sillavu|selavu|sellavu|kuduth|koduth|vaangi|vangi|vaang|செலவாகி/i
const VERB = /remind|task|todo|to do|need to|have to|must|should|call|book|visit|follow ?up|don'?t forget|நினைவூட்|வேண்டும்|வேணும்|செய்ய|போக|அழை|pananum|panunum|pannanum|pannanu|seiyanum|seyyanum|venum|vendum|poganum|பண்ணணும்|பண்ணனும்|செய்யணும்/i

const TOP = [[/clean|sweep|debris|sutham|suththam|kooti|சுத்தம்|பெருக்/i, 'Cleaning'], [/bore ?well|borewell|போர்வெல்/i, 'Borewell'], [/compound wall|\bgate\b|fence|கேட்/i, 'Compound'], [/waterproof|seepage|leakage/i, 'Waterproofing']]
const DONE = /pani ?irukk?en|pannitt?en|panniten|panniyachu|mudinjuchu|mudinjathu|mudichuten|mudichiten|முடிந்தது|முடிஞ்சது|பண்ணிட்டேன்|பண்ணி இருக்கேன்|பண்ணியாச்சு|\bdone\b|completed|finished/i
const NEED = /pananum|panunum|pannanum|seiyanum|seyyanum|venum|vendum|need to|have to|new task|new work|pudusa|puthusa|புதுசா|புதிய வேலை|பண்ணணும்|பண்ணனும்|செய்யணும்|வேணும்|வேண்டும்/i
const SP = /aa?iruk|aairuk|airuk|aayiduch|aagiduch|aachu|ஆச்சு|ஆயிருக்கு|ஆகியிருக்கு|ஆயிடுச்சு/i
const NEWT = /new task|new work|(?:pudusa|puthusa)\s+(?:oru\s+)?(?:tasku|task|velai|vela)|புதுசா\s+(?:ஒரு\s+)?(?:டாஸ்க்|வேலை)|புதிய\s+(?:டாஸ்க்|வேலை)|^\s*tasku?\s*[:\-]/i
const LEAD = /^\s*(?:new task|new work|(?:pudusa|puthusa)\s+(?:oru\s+)?(?:tasku|task|velai|vela)|புதுசா\s+(?:ஒரு\s+)?(?:டாஸ்க்|வேலை)|புதிய\s+(?:டாஸ்க்|வேலை)|tasku?)\s*[:\-,]?\s*(?:enna ?-? ?na\s*,?\s*)?/i
const QUE = /\?|mudinja\s?(tha|ya)|mudinjucha|mudinchucha|mudinchatha|முடிந்ததா|முடிஞ்சதா|status|enna aachu|என்ன ஆச்சு/i

export function parse(text, stages = [], tasks = []) {
  const t = text.trim()
  let s = t.replace(/[௦-௯]/g, c => '௦௧௨௩௪௫௬௭௮௯'.indexOf(c))
  SANDHI.forEach(([w, n]) => { s = s.split(w).join(n + ' ஆயிரம்') })
  const tk = s.replace(/₹/g, ' ₹ ').replace(/(\d)(?=[^\d\s,.])/g, '$1 ').replace(/([^\d\s,.])(?=\d)/g, '$1 ').split(/\s+/).filter(Boolean).map(x => x.replace(/[,;:!?.]+$/, ''))
  const norm = tk.join(' '), groups = []
  let g = null, last = ''
  tk.forEach((x, i) => {
    const k = kind(x)
    if (!k) { g = null; last = ''; return }
    if (!g || (k === 'd' && (last === 'd' || last === 'w')) || (k === 'w' && last === 'd')) { g = { tot: 0, cur: 0, i0: i }; groups.push(g) }
    g.i1 = i
    if (k === 'd') g.cur += parseFloat(x.replace(/,/g, ''))
    else if (k === 'w') g.cur += W[x.toLowerCase()]
    else { const m = mult(x); if (m === 100) g.cur = (g.cur || 1) * 100; else { g.tot += (g.cur || 1) * m; g.cur = 0 } }
    last = k
  })
  const nums = groups.map(q => ({ n: q.tot + q.cur, unit: unitRe.test(tk[q.i1 + 1] || ''), cur: CUR_B.test(tk[q.i0 - 1] || '') || CUR_A.test(tk[q.i1 + 1] || '') }))
  const rate = (norm.match(/(?:@|each|per\s+\w+)\s*(?:rs\.?|₹)?\s*(\d[\d,]*)/i) || norm.match(/(\d[\d,]*)\s*(?:each|per\s+\w+)/i) || [])[1]
  const rt = rate && Number(rate.replace(/,/g, ''))
  let amount = (nums.find(x => x.cur) || {}).n
  if (amount == null) { const o = nums.filter(x => !x.unit).map(x => x.n); if (o.length) amount = Math.max(...o) }
  let qty = (nums.find(x => x.unit) || {}).n
  if (qty == null && nums.length > 1) { const mn = Math.min(...nums.map(x => x.n)); if (mn < amount) qty = mn }
  if (rt && qty && (amount == null || amount === qty || amount === rt)) amount = qty * rt
  if (amount === qty) qty = undefined
  const NEWP = /^\s*(?:(?:create|plan|new|make)\b|add\s+(?:an?\s+)?(?:new\s+)?(?:part|stage)\b)\s*(?:an?\s+|the\s+|new\s+)?(?:part\s+|stage\s+)?/i
  const EXT = /(extend|increase|raise|top ?up|add|extra|additional).*(budget|loan)|(budget|loan).*(extend|increase|raise|top ?up|add|extra|கூட்ட|அதிகரி)|பட்ஜெட்.*(கூட்ட|அதிகரி)/i
  const np = t.match(NEWP)
  if (np) {
    const rest = t.slice(np[0].length)
    const nm = (rest.split(/\s+(?:and|which|it|that|this|costed|cost|costs|spent|paid|around|about|approx|approximately|for|rs|rupees?)(?=\s|\.|$)|[₹=,.:\-\d]/i)[0] || '').replace(/\s*\b(?:part|stage)$/i, '').trim()
    if (nm && /^[A-Za-z\u0B80-\u0BFF]/.test(nm) && !/^(budget|loan)\b/i.test(nm)) {
      const plan = /\bplan(ned)?\b|allocate|set aside/i.test(t), spentF = /cost(ed|s)?\b|spent|paid|took|கொடுத்த|செலவ/i.test(t)
      return { type: 'part', name: nm.split(/\s+/).map(w => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' '), amount: amount || 0, mode: spentF && !plan ? 'spent' : 'plan', extend: /extend|increase|extra|additional|top ?up/i.test(t) }
    }
  }
  if (amount && EXT.test(t)) return { type: 'extend', amount }
  const k = KW.find(x => x[0].test(t))
  const other = /\b(other|personal|non[- ]?build|not (?:for )?(?:the )?(?:build|house))\b|வேறு|சொந்த/i.test(t)
  const own = stages.find(n => t.toLowerCase().includes(n.toLowerCase()))
  const tp = TOP.find(x => x[0].test(t))
  const topic = own || (tp ? tp[1] : k && stages.includes(k[2]) ? k[2] : '')
  const stage = other ? 'Other' : topic
  const vendor = ((t.match(/\b(?:from|at)\s+([A-Za-z][A-Za-z .&'-]{1,26}?)(?=\s+(?:for|rs|rupees|₹|\d)|[,.]|$)/i) || [])[1] || (t.match(/(\S+(?:\s\S+)?)\s*(?:கடையில்|கடை|இடம்)/) || [])[1] || '').trim()
  const now = new Date()
  let off = /நாளை மறுநாள்|day after/i.test(t) ? 2 : /நாளை|tomorrow|\bnaa?lai/i.test(t) ? 1 : /அடுத்த வாரம்|next week/i.test(t) ? 7 : 0
  const inN = norm.match(/in\s+(\d+)\s+days?/i) || norm.match(/(\d+)\s*(?:நாட்களில்|நாளில்)/)
  if (inN) off = +inN[1]
  else if (!off) { const wd = DAYS.find(x => x[0].test(t)); if (wd) off = (wd[1] - now.getDay() + 7) % 7 || 7 }
  const done0 = DONE.test(t), need = NEED.test(t), spend = PAST.test(t) || SP.test(t) || done0, done = done0 || (spend && !need), ttl = t.replace(LEAD, '').trim() || t
  const res = topic ? [...TOP.filter(y => y[1] === topic).map(y => y[0]), ...KW.filter(y => y[2] === topic).map(y => y[0])] : []
  if (own) res.push(new RegExp(own.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'))
  const ex = res.length ? tasks.find(x => !x.done && res.some(r => r.test(x.title || ''))) : null
  const exist = ex && { id: ex.id, title: ex.title, due: ex.due }
  if (exist && amount == null && QUE.test(t)) return { type: 'ask', task: exist }
  if (topic && amount != null && spend && (need || exist || done0 || tp)) return { type: 'combo', topic, amount, done, existing: exist, kind: k ? k[1] : 'labour', note: t }
  const isTask = NEWT.test(t) && !(amount != null && spend) || !PAST.test(t) && (VERB.test(t) || off > 0 || amount == null)
  if (isTask) return exist ? { type: 'ask', task: exist } : { type: 'task', title: topic && ttl.length > 40 ? topic : ttl, stage, due: iso(addD(now, off)) }
  const back = /yesterday|நேற்று/i.test(t) ? -1 : 0
  return { type: 'expense', item: t, amount, qty, kind: k ? k[1] : other ? 'other' : 'material', stage, vendor, date: iso(addD(now, back)) }
}
