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
  carrier: 'Only one carrier allowed',
  required: 'Missing: ',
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
  required: 'Не хватает: ',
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

const tr=(ru,en)=>english?en:ru
const shared=Boolean(readShare())
function readShare(){
  const raw=location.hash.slice(1)
  if(!/^wc27-v1-[0-9a-z]{1,2}(?:\.[0-9a-z]{1,2}){0,7}$/.test(raw))return null
  const ids=raw.slice(8).split('.').map(s=>parseInt(s,36))
  return ids.every(i=>ships[i])?ids:null
}
function sharedURL(){
 const url=new URL(location.href)
 url.search=''
 url.hash='wc27-v1-'+roster.map(i=>i.toString(36)).join('.')
 return url.href
}
if(location.hash.startsWith('#wc27-')){
 const ids=readShare()
 const box=document.createElement('div')
 box.id='share-notice'
 box.textContent=ids?tr('Состав по ссылке. Ваш черновик сохранён','Shared lineup. Your draft is safe'):tr('Не удалось прочитать ссылку','Invalid lineup link')
 const home=document.createElement('a')
 home.href=location.pathname
 home.textContent=tr('Мой состав','My lineup')
 box.append(home)
 document.querySelector('.calc').before(box)
 if(ids)roster=ids
}
addEventListener('hashchange',e=>{
 if([e.oldURL,e.newURL].some(u=>new URL(u).hash.startsWith('#wc27-')))location.reload()
})
function preview(total,draft,errors){
 const cv=$('manifest'),ctx=cv.getContext('2d')
 const rows=order.flatMap(c=>roster.map(id=>rowById[id]).filter(s=>s.c===c))
 const notes=errors.slice()
 if(rows.length<8)notes.unshift(tr('Неполный состав','Incomplete lineup'))
 const accent='#efc77a',paper='#faf6eb',muted='#c3bdb0',red='#ff7979'
 ctx.font='500 38px Golos, sans-serif'
 const warnings=notes.flatMap(note=>{
   const lines=['']
   for(const word of note.split(' ')){
     const i=lines.length-1, line=(lines[i]+' '+word).trim()
     if(ctx.measureText(line).width>935)lines.push(word)
     else lines[i]=line
   }
   return lines
 })
 const start=450+(warnings.length?warnings.length*51+25:0)
 cv.width=1080;cv.height=start+rows.length*86+84
 cv.removeAttribute('aria-hidden')
 cv.setAttribute('role','img')
 cv.setAttribute('aria-label',$('export-text').value)
 const write=(msg,x,y,size,color=paper,font='500',align='left',max=970)=>{
   ctx.fillStyle=color;ctx.font=font+' '+size+'px '+(font==='600'?'Spectral':'Golos')
   ctx.textAlign=align;ctx.fillText(msg,x,y,max)
 }
 const rule=(y,x=54,end=1026)=>{ctx.fillStyle='#48453e';ctx.fillRect(x,y,end-x,2)}
 const paint=(photo,crest)=>{
   ctx.fillStyle='#171715';ctx.fillRect(0,0,1080,cv.height)
   if(photo){
     ctx.drawImage(photo,0,0,1080,360)
     const shade=ctx.createLinearGradient(0,0,0,360)
     shade.addColorStop(0,'#00000045');shade.addColorStop(.79,'#17171500');shade.addColorStop(1,'#171715')
     ctx.fillStyle=shade;ctx.fillRect(0,0,1080,360)
   }
   if(crest)ctx.drawImage(crest,49,32,86,86)
   write('GARDEMARINES',crest?151:54,87,32,accent)
   write(roster.length+' / 8 '+tr('кораблей','ships'),54,415,43,roster.length<8?red:paper)
   write(total+' / 132 '+tr('очка','points'),1026,415,43,total>132?red:accent,'500','right')
   if(warnings.length){
     ctx.fillStyle=red
     ctx.fillRect(54,450,5,warnings.length*51)
     warnings.forEach((n,i)=>write(n,82,487+i*51,38,red))
   }
   rule(start)
   rows.forEach((s,i)=>{
     const y=start+i*86,first=rows[i-1]?.c!==s.c
     if(i)rule(y,first?54:386)
     if(first){
       ctx.save();ctx.translate(54,y+23);ctx.scale(1.95,1.95);ctx.fillStyle=accent;ctx.fill(new Path2D(paths[s.c]));ctx.restore()
       write(names[s.c],132,y+56,34,muted,'500','left',237)
     }
     write(s.n,386,y+57,41,paper,'500','left',540)
     write(s.p,1026,y+57,41,accent,'500','right')
   })
   const end=start+rows.length*86
   rule(end)
   write('gardemarines.ru',540,cv.height-31,32,muted,'500','center')
 }
 paint()
 const image=async src=>{const img=new Image();img.src=src;await img.decode();return img}
 const id=++previewId
 $('png').disabled=true
 Promise.all([image('/assets/images/aurora.webp'),image('/assets/images/crest-medium.webp'),document.fonts.load('500 41px Golos', 'GDM '+rows.map(s=>s.n).join(' '))]).then(([a,b])=>{
  if(id===previewId)paint(a,b)
 }).catch(()=>{}).finally(()=>{if(id===previewId)$('png').disabled=false})
 $('png').onclick=()=>{
  const a=document.createElement('a')
  a.href=cv.toDataURL('image/png')
  a.download='GDM-Winter-Cup-27'+(draft?'-draft':'')+'.png'
  document.body.append(a)
  a.click()
  a.remove()
 }
}
let previewId=0
$('link-copy').onclick=async()=>{
 const url=sharedURL()
 try{await navigator.clipboard.writeText(url);$('copy-status').textContent=tr('Ссылка скопирована','Link copied')}
 catch{const box=$('manual');box.value=url;box.hidden=false;box.focus();box.select();$('copy-status').textContent=ui.manual}
}

if(shared){
 document.querySelector('.lang-btn').hash=location.hash
 document.querySelectorAll('a[href^="#"]').forEach(a=>a.onclick=e=>{
  e.preventDefault();document.querySelector(a.hash).scrollIntoView()
 })
}
function update(next, remember = true) {
  if (remember) undoStack.push(roster)
  roster = next
  if(shared && roster.length) document.querySelector('.lang-btn').hash=new URL(sharedURL()).hash
  if(!shared) try { localStorage.setItem(key, JSON.stringify(roster)) } catch {}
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
    ...(roster.length<8?[tr('Неполный состав','Incomplete lineup')]:[]),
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

  lines.push('', 'https://gardemarines.ru/')
  $('export-text').value = lines.join('\n')
  $('copy-status').textContent = ''
  $('download').onclick = () => downloadRoster(draft)
  $('manual').hidden=true
  $('export-text').hidden=true
  $('manifest').hidden=false
  preview(total,draft,errors)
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
    $('manifest').hidden=true
    field.hidden=false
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
