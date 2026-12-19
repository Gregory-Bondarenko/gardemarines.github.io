const groups=[
'Sharki:21|Z-52:21|Gdańsk:21|Halland:22|Burrows:20|F. Sherman:19|Gearing:18|Daring:17|Kleber:16|Vampire II:17|La Pampa:15|Khabarovsk:14|A. Regolo:13|Shimakaze:12',
'Gouden Leeuw:23|Brisbane:22|Brisbane B:22|Defence:21|Des Moines:21|Worcester:21|Minotaur:20|Hindenburg:19|Smolensk:19|Venezia:19|Stalingrad:18|Alaska:17|Alaska B:17|Napoli:18|Napoli B:18|Puerto Rico:17|Austin:18|Castilla:16|Henri IV:15|Marseille:16|San Martín:16|Gibraltar:15|Hildebrand:15|Jinan:15|Yoshino:14|Colbert:13|Sevastopol:12|Zao:11',
'Louisiana:23|Aki:23|Aki SE 25:23|Rhode Island:22|Rhode Island B:22|Incomparable:20|Incomparable SE 25:20|Preussen:21|Ruggiero di Lauria:21|Ohio:20|BA Montana:20|Conqueror:18|Shikishima:19|St. Vincent:19|Thunderer:19|Yamato:19|Vermont:18|C. Colombo:17|Montana:16|Slava:17|Kremlin:15|Mecklenburg:13|Mecklenburg Golden:13|Bourgogne:13|Schlieffen:12|Großer Kurfürst:11|Libertad:14',
'Graf Zeppelin:7|Graf Zeppelin B:7|Indomitable:7|Theseus:7|Chkalov:6|AL Formidable:5|Implacable:4|Kaga:4|Saipan:4|Shōkaku:4|Enterprise:3|Lexington:3|August von Parseval:2|Pobeda:1']
const $ = id => document.getElementById(id)
const english = document.documentElement.lang === 'en'
const names = english ? ['Destroyers','Cruisers','Battleships','Carriers'] : ['Эсминцы','Крейсеры','Линкоры','Авианосцы']
const ui = english ? {
  banned: 'Banned',
  add: 'Add',
  title: 'Winter Cup 27 | Gardemarines [GDM]',
  draft: 'Draft lineup',
  team: 'Team lineup',
  ships: 'Ships: ',
  points: 'Points: ',
  of: ' of ',
  copied: 'Lineup copied',
  manual: 'Copy the selected text manually.',
  over: 'Over the point limit by ',
  carrier: 'Only one aircraft carrier is allowed.',
  required: 'Change your lineup. Missing classes: ',
  libertad: 'Libertad is banned.',
  lineup: 'Lineup ',
  ascending: 'Points, low to high',
  descending: 'Points, high to low',
  cost: 'points',
  remaining: 'Remaining',
  budget: 'Lineup points',
  remove: 'Remove'
} : {
  banned: 'Запрещён',
  add: 'Добавить',
  title: 'Winter Cup 27 | Гардемарины [GDM]',
  draft: 'Черновик состава',
  team: 'Состав команды',
  ships: 'Корабли: ',
  points: 'Очки: ',
  of: ' из ',
  copied: 'Состав скопирован',
  manual: 'Скопируйте выделенный текст вручную.',
  over: 'Превышен лимит очков: +',
  carrier: 'Допускается только один авианосец',
  required: 'Нужна замена. В состав должны войти: ',
  libertad: 'Libertad запрещён',
  lineup: 'Состав ',
  ascending: 'Очки по возрастанию',
  descending: 'Очки по убыванию',
  cost: 'очки',
  remaining: 'Осталось',
  budget: 'Очки состава',
  remove: 'Убрать'
}
// Class ids also index the saved catalog. Only change the display order.
const order = [3,0,1,2]
const paths = [
  'M1 3 29 10 1 17Z',
  'M1 3H15L7 17H1Z M18 3H20L29 10 20 17H10Z',
  'M1 3H9L1 17Z M12 3H17L9 17H4Z M20 3H21L29 10 21 17H12Z',
  'M1 3H15V8.6H1Z M1 11.4H15V17H1Z M18 3H21L29 10 21 17H18Z'
]
const cls=paths.map((path,i)=>'<svg class="symbol" viewBox="0 0 30 20" role="img" aria-label="'+names[i]+'"><title>'+names[i]+'</title><path fill="currentColor" d="'+path+'"/></svg>')
const ships=groups.flatMap((g,c)=>g.split('|').map(v=>{let [n,p]=v.split(':');return {n,p:+p,c}}))
// Keep raw IDs stable for saved lineups. Only group equivalent editions.
const catalogRows = []
const rowById = []
for (const [id, ship] of ships.entries()) {
  const base = ship.n === 'Sharki' ? 'Z-52' : ship.n.replace(/ (?:B|CE|SE 25|Golden)$/, '')
  const baseId = ships.findIndex(s => s.n === base && s.c === ship.c && s.p === ship.p)
  const i = baseId < 0 ? id : baseId
  if (!rowById[i]) {
    rowById[i] = {...ships[i], i, variants: []}
    catalogRows.push(rowById[i])
  }
  rowById[id] = rowById[i]
  if (id !== i) rowById[i].variants.push(ship.n)
}

function shipLabel(row, html = false) {
  if (!row.variants.length) return row.n
  const extra = '(' + row.variants.join(', ') + ')'
  return row.n + (html ? ' <span class="edition">' + extra + '</span>' : ' ' + extra)
}

const key = 'wc27-roster-v2'
const undoStack = []
let roster = []
let ascending = false

// Keep the old two-team data intact. Prefer the first nonempty lineup.
try {
  const saved = JSON.parse(localStorage.getItem(key))
  const old = saved === null ? JSON.parse(localStorage.getItem('wc27-111226-v1')) : null
  const ids = saved ?? old?.find(team => team?.length)
  if (Array.isArray(ids) && ids.length <= 8 && ids.every(i => Number.isInteger(i) && ships[i])) roster = ids
} catch {}

function update(next, remember = true) {
  if (remember) undoStack.push(roster)
  roster = next
  try { localStorage.setItem(key, JSON.stringify(roster)) } catch {}
  render()
}

function catalog() {
  const filter = Number($('category').value)
  const rows = catalogRows.filter(s => filter === -1 || filter === s.c)
  rows.sort((a,b) => ascending ? a.p-b.p : b.p-a.p)
  $('count').textContent = rows.length + ui.of + catalogRows.length
  const active = document.activeElement?.dataset.ship
  $('list').innerHTML = rows.map(s => {
    const n = roster.filter(i => rowById[i] === s).length
    const banned = s.n === 'Libertad'
    return `<button class="ship" data-ship="${s.i}" ${roster.length===8 || banned ? 'disabled' : ''} aria-label="${banned?ui.banned:ui.add} ${shipLabel(s)}, ${names[s.c]}, ${ui.cost}: ${s.p}">
      ${cls[s.c]}<span>${shipLabel(s,true)}${n ? ' <em>×'+n+'</em>' : ''}${banned ? ` <small>${ui.banned}</small>` : ''}</span><b>${s.p}</b><i aria-hidden="true" class="${banned?'':'plus'}"></i></button>`
  }).join('')
  if (active) $('list').querySelector('[data-ship="'+active+'"]')?.focus({preventScroll:true})
}

function openExport(total, errors) {
  const draft = roster.length < 8 || errors.length > 0
  const lines = [
    ui.title,
    draft ? ui.draft : ui.team,
    ui.ships + roster.length + ui.of + '8',
    ui.points + total + ui.of + '132',
    ...errors
  ]
  for (const c of order) {
    const group = roster.map(id => rowById[id]).filter(ship => ship.c === c)
    if (!group.length) continue
    lines.push('', names[c] + ' – ' + group.length)
    for (const ship of group) lines.push(shipLabel(ship) + ' (' + ship.p + ')')
  }

  $('export-text').value = lines.join('\n')
  $('copy-status').textContent = ''
  $('download').onclick = () => downloadRoster(draft)
  $('export-dialog').showModal()
}

// Older browsers dispatch backdrop clicks to the dialog itself.
const exportDialog = $('export-dialog')
if (!('closedBy' in exportDialog)) {
  let startedOutside = false
  function onBackdrop(event) {
    const rect = exportDialog.getBoundingClientRect()
    return event.target === exportDialog &&
      (event.clientX < rect.left || event.clientX >= rect.right ||
       event.clientY < rect.top || event.clientY >= rect.bottom)
  }
  exportDialog.addEventListener('pointerdown', event => {
    startedOutside = onBackdrop(event)
  })
  exportDialog.addEventListener('click', event => {
    if (startedOutside && onBackdrop(event)) exportDialog.close()
    startedOutside = false
  })
}

$('copy').onclick = async () => {
  const field = $('export-text')
  try {
    await navigator.clipboard.writeText(field.value)
    $('copy-status').textContent = ui.copied
  } catch {
    field.focus()
    field.select()
    $('copy-status').textContent = ui.manual
  }
}

function downloadRoster(draft) {
  const file = new Blob(['\uFEFF', $('export-text').value.replace(/\n/g, '\r\n'), '\r\n'], {type:'text/plain;charset=utf-8'})
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'GDM-Winter-Cup-27' + (draft ? '-draft' : '') + '.txt'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

function render() {
  const total = roster.reduce((sum,id) => sum + ships[id].p,0)
  const counts = names.map((_,c) => roster.filter(i => ships[i].c===c).length)
  const missing = (english ? ['destroyer','cruiser','battleship','aircraft carrier'] : ['эсминец','крейсер','линкор','авианосец']).filter((_,i) => !counts[i])
  const errors = []
  if (total > 132) errors.push(ui.over+(total-132))
  if (counts[3] > 1) errors.push(ui.carrier)
  if (missing.length > 8-roster.length) errors.push(ui.required+missing.join(', '))
  if (roster.some(i => ships[i].n==='Libertad')) errors.push(ui.libertad)
  $('heading').textContent = ui.lineup+roster.length+ui.of + '8'
  $('jump').textContent = ui.lineup+roster.length+'/8'
  $('budget').textContent = total+' / 132'
  $('jump').classList.toggle('warning',!!errors.length)
  $('budget').className = errors.length ? 'bad' : ''
  $('undo').disabled = !undoStack.length
  $('clear').disabled = !roster.length
  $('save-roster').disabled = !roster.length
  $('save-roster').onclick = () => openExport(total, errors)
  $('summary').innerHTML = `
    <div class="row balance"><div><strong>${total}</strong>${ui.of}132 ${ui.cost}</div><span>${ui.remaining}: ${Math.max(0,132-total)}</span></div>
    <progress aria-label="${ui.budget}" max="132" value="${total}" class="${total>132?'bad':''}"></progress>
    <div id="checks">${order.map(i=>`<span class="${i===3&&counts[i]>1?'bad':counts[i]?'met':''}">${cls[i]}${names[i]} <b>${counts[i]}</b></span>`).join('')}</div>
    ${errors.length ? '<div role="alert" id="status" class="bad">'+errors.join('<br>')+'</div>' : ''}`
  $('roster').innerHTML = roster.map((id,i)=>({id,i,rank:order.indexOf(ships[id].c)}))
    .sort((a,b)=>a.rank-b.rank)
    .map(({id,i,rank},pos,sorted)=>{
    const s = rowById[id]
    return `<div class="slot${pos && rank!==sorted[pos-1].rank ? ' group-start' : ''}">${cls[s.c]}<span>${shipLabel(s,true)}</span><b>${s.p}</b><button aria-label="${ui.remove} ${shipLabel(s)}" data-index="${i}"><i class="plus" aria-hidden="true"></i></button></div>`
  }).join('')
  catalog()
}

$('list').onclick = event => {
  const button = event.target.closest('button')
  if (!button || button.disabled) return
  update([...roster,Number(button.dataset.ship)])
  if (roster.length===8 && matchMedia('(max-width:760px)').matches) $('selection').scrollIntoView()
}
$('roster').onclick = event => {
  const button = event.target.closest('button')
  if (button) update(roster.filter((_,i)=>i!==Number(button.dataset.index)))
}
$('clear').onclick = () => update([])
$('undo').onclick = () => { if (undoStack.length) update(undoStack.pop(),false) }
$('category').onchange = () => { catalog(); $('list').scrollTop=0 }
$('price').onclick = () => {
  ascending = !ascending
  $('price').classList.toggle('ascending',ascending)
  $('price').setAttribute('aria-label',ascending ? ui.ascending : ui.descending)
  $('category').onchange()
}

const columns = names.map((_,c) => catalogRows.filter(s => s.c===c).sort((a,b)=>b.p-a.p))
$('classes').innerHTML = names.map(n=>'<th scope="col">'+n+'</th>').join('')
$('costs').innerHTML = Array.from({length:Math.max(...columns.map(col=>col.length))},(_,i)=>
  '<tr>'+columns.map(col=>{
    const s = col[i]
    if (!s) return '<td></td>'
    return `<td><div><span>${shipLabel(s,true)}</span><b>${s.n==='Libertad'?ui.banned:s.p}</b></div></td>`
  }).join('')+'</tr>'
).join('')

render()
