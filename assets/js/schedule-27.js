const root = document.getElementById('stages')
const failure = document.getElementById('failure')
const en = document.documentElement.lang === 'en'
const labels = {
  'Подготовка': 'Preparation', 'Группа': 'Group stage', '1/8 финала': 'Round of 16',
  '1/4 финала': 'Quarterfinal', '1/2 финала': 'Semifinal', 'Финал': 'Final',
  'За 3 место': 'Third place'
}
const kinds = {WC27: 'WC27', ELO: 'ELO', Scrim: en ? 'Scrim' : 'Тренировка'}
const node = (tag, text) => {
  const item = document.createElement(tag)
  item.textContent = text
  return item
}

function match(game) {
  const row = document.createElement('li')
  const date = new Date(game.start)
  const time = node('time', date.toLocaleDateString(en ? 'en-GB' : 'ru-RU', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Moscow'
  }))
  time.dateTime = game.start
  time.append(node('small', game.start.slice(11,16) + (en ? ' MSK' : ' МСК')))
  const opponent = node('b', game.opponent)
  const stage = en ? labels[game.stage] : game.stage
  const meta = game.type === 'Scrim' ? stage : [kinds[game.type], stage].filter(Boolean).join(' · ')
  if (meta) opponent.append(node('small', meta))
  row.append(time, opponent)
  if (game.score) {
    const [a,b] = game.score
    const result = node('strong', a + ':' + b)
    const words = en ? ['Loss','Draw','Win'] : ['Поражение','Ничья','Победа']
    result.append(node('small', words[1 + Math.sign(a-b)]))
    row.append(result)
  }
  return row
}

function section(title, games) {
  const block = document.createElement('section')
  block.className = 'cup-stage'
  const list = document.createElement('ul')
  list.className = 'fixture-list'
  list.append(...games.map(match))
  block.append(node('h3', title), list)
  return block
}

function render(games) {
  const content = document.createDocumentFragment()
  for (const history of [false, true]) {
    const rows = games.filter(g => !!g.score === history)
    if (!rows.length) continue
    if (history) rows.reverse()
    const title = history ? (en ? 'Results' : 'Результаты') : (en ? 'Schedule' : 'Расписание')
    content.append(section(title, rows.filter(g => g.type !== 'Scrim')))
    const practices = rows.filter(g => g.type === 'Scrim')
    if (practices.length) {
      const details = document.createElement('details')
      details.className = 'practice'
      details.open = practices.length === rows.length || !!root.querySelector('details[data-group="'+history+'"][open]')
      details.dataset.group = history
      const summary = node('summary', (en ? 'Scrims' : 'Тренировки') + ' (' + practices.length + ')')
      const list = document.createElement('ul')
      list.className = 'fixture-list'
      list.append(...practices.map(match))
      details.append(summary, list)
      content.lastChild.append(details)
    }
  }
  if (!games.length) {
    const empty = node('p', en ? 'No matches announced yet.' : 'Матчи пока не объявлены.')
    empty.className = 'pending'
    content.append(empty)
  }
  root.replaceChildren(content)
}

let previous
async function refresh() {
  try {
    const response = await fetch('/assets/data/wc27.json', {cache:'no-cache', signal:AbortSignal.timeout(15000)})
    if (!response.ok) throw Error()
    const data = await response.text()
    if (data !== previous) {
      render(JSON.parse(data))
      previous = data
    }
    failure.hidden = true
  } catch {
    failure.hidden = previous !== undefined
  } finally {
    setTimeout(refresh, 15 * 60 * 1000)
  }
}
root.dataset.loading = 'true'
refresh()
