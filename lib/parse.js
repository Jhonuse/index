export const TA = /[\u0B80-\u0BFF]/
const iso = d => d.toLocaleDateString('en-CA')
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const NW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30, forty: 40, fifty: 50, ஒன்று: 1, ஒரு: 1, இரண்டு: 2, மூன்று: 3, நான்கு: 4, ஐந்து: 5, ஆறு: 6, ஏழு: 7, எட்டு: 8, ஒன்பது: 9, பத்து: 10, இருபது: 20, முப்பது: 30, நாற்பது: 40, ஐம்பது: 50 }
const DAYS = [[/sun|ஞாயிறு/i, 0], [/mon|திங்கள்/i, 1], [/tue|செவ்வாய்/i, 2], [/wed|புதன்/i, 3], [/thu|வியாழன்/i, 4], [/fri|வெள்ளி/i, 5], [/sat|சனி/i, 6]]
// [regex, kind, stage] first match wins. Add words here to teach it more.
const KW = [
  [/electrician|எலக்ட்ரீஷியன்/i, 'labour', 'Electrical'], [/plumber|பிளம்பர்/i, 'labour', 'Plumbing'],
  [/painter|பெயிண்டர்/i, 'labour', 'Painting'], [/tiler|tile work|டைல்ஸ் வேலை/i, 'labour', 'Flooring'],
  [/carpenter|தச்சர்/i, 'labour', 'Doors & Windows'],
  [/labou?r|worker|mason|maistry|helper|wage|salary|கூலி|சித்தாள்|மேஸ்திரி|சம்பளம்|ஆள்/i, 'labour', ''],
  [/transport|lorry|truck|auto|freight|லாரி|ஆட்டோ/i, 'transport', ''],
  [/brick|செங்கல்/i, 'material', 'Brickwork'],
  [/ready ?mix|rmc|cement|concrete|சிமெண்ட்|சிமென்ட்|சிமெண்டு/i, 'material', 'Structure'],
  [/m[- ]?sand|sand|மணல்|எம் சாண்ட்/i, 'material', 'Structure'],
  [/tmt|steel|rod|binding wire|கம்பி|இரும்பு/i, 'material', 'Structure'],
  [/jelly|blue metal|aggregate|ஜல்லி/i, 'material', 'Structure'],
  [/foundation|footing|அடித்தளம்/i, 'material', 'Foundation'],
  [/plaster|பிளாஸ்டர்/i, 'material', 'Plastering'],
  [/pipe|tap|plumb|tank|sump|பைப்|குழாய்|தொட்டி/i, 'material', 'Plumbing'],
  [/wire|cable|switch|mcb|electric|light|fan|வயர்|சுவிட்ச்|மின்/i, 'material', 'Electrical'],
  [/tile|granite|marble|flooring|டைல்|கிரானைட்/i, 'material', 'Flooring'],
  [/paint|putty|primer|emulsion|பெயிண்ட்/i, 'material', 'Painting'],
  [/door|window|grill|plywood|teak|கதவு|ஜன்னல்/i, 'material', 'Doors & Windows'],
]
const UNIT = 'bags?|bag|மூட்டை|loads?|லோடு|units?|nos|pieces?|pcs|sheets?|days?|நாள்|kg|கிலோ|tons?|டன்|feet|ft|sqft|trips?|rods?|லாரி'
const PAST = /paid|bought|spent|gave|given|purchased|advance|கொடுத்த|வாங்கின|வாங்கிய|செலவு/i
const VERB = /remind|task|todo|to do|need to|have to|must|should|call|book|visit|follow ?up|don'?t forget|நினைவூட்|வேண்டும்|வேணும்|செய்ய|போக|அழை/i

export function parse(text, stages = []) {
  const t = text.trim()
  const norm = t.replace(/[௦-௯]/g, c => '௦௧௨௩௪௫௬௭௮௯'.indexOf(c)).split(/\s+/).map(w => NW[w.toLowerCase()] ?? w).join(' ')
  const nums = [], re = new RegExp(`(\\d[\\d,]*(?:\\.\\d+)?)\\s*(lakhs?|lacs?|லட்சம்|thousand|k\\b|ஆயிரம்|hundred|நூறு)?\\s*(${UNIT})?`, 'gi')
  let m
  while ((m = re.exec(norm))) {
    let n = parseFloat(m[1].replace(/,/g, '')); const u = (m[2] || '').toLowerCase()
    if (/lakh|lac|லட்சம்/.test(u)) n *= 1e5; else if (/thousand|^k|ஆயிரம்/.test(u)) n *= 1e3; else if (/hundred|நூறு/.test(u)) n *= 100
    const b = norm.slice(Math.max(0, m.index - 6), m.index), a = norm.slice(m.index + m[0].length, m.index + m[0].length + 10)
    nums.push({ n, unit: !!m[3] && !m[2], cur: /(₹|rs\.?|rupees?)\s*$/i.test(b) || /^\s*(₹|rs\b|rupees?|ரூபாய்|ரூ|க்கு)/i.test(a) })
  }
  const rate = (norm.match(/(?:@|each|per\s+\w+)\s*(?:rs\.?|₹)?\s*(\d[\d,]*)/i) || norm.match(/(\d[\d,]*)\s*(?:each|per\s+\w+)/i) || [])[1]
  const qn = nums.find(x => x.unit)
  let amount = (nums.find(x => x.cur) || {}).n
  if (amount == null) { const o = nums.filter(x => !x.unit).map(x => x.n); if (o.length) amount = Math.max(...o) }
  let qty = qn ? qn.n : undefined
  if (qty == null && nums.length > 1) { const mn = Math.min(...nums.map(x => x.n)); if (mn < amount) qty = mn }
  const rt = rate && Number(rate.replace(/,/g, ''))
  if (rt && qty && (amount == null || amount === qty || amount === rt)) amount = qty * rt
  if (amount === qty) qty = undefined
  const k = KW.find(x => x[0].test(t))
  const stage = k && stages.includes(k[2]) ? k[2] : ''
  const vendor = ((t.match(/\b(?:from|at)\s+([A-Za-z][A-Za-z .&'-]{1,26}?)(?=\s+(?:for|rs|rupees|₹|\d)|[,.]|$)/i) || [])[1] || (t.match(/(\S+(?:\s\S+)?)\s*(?:கடையில்|கடை|இடம்)/) || [])[1] || '').trim()
  const now = new Date()
  let off = /நாளை மறுநாள்|day after/i.test(t) ? 2 : /நாளை|tomorrow/i.test(t) ? 1 : /அடுத்த வாரம்|next week/i.test(t) ? 7 : 0
  const inN = norm.match(/in\s+(\d+)\s+days?/i) || norm.match(/(\d+)\s*(?:நாட்களில்|நாளில்)/)
  if (inN) off = +inN[1]
  else if (!off) { const wd = DAYS.find(x => x[0].test(t)); if (wd) off = (wd[1] - now.getDay() + 7) % 7 || 7 }
  const isTask = !PAST.test(t) && (VERB.test(t) || off > 0 || amount == null)
  if (isTask) return { type: 'task', title: t, stage, due: iso(addD(now, off)) }
  const back = /yesterday|நேற்று/i.test(t) ? -1 : 0
  return { type: 'expense', item: t, amount, qty, kind: k ? k[1] : 'material', stage, vendor, date: iso(addD(now, back)) }
}
