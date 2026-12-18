const root = document.getElementById('stages')
const failure = document.getElementById('failure')
const en = document.documentElement.lang === 'en'
const labels = {
  'Подготовка': 'Preparation', 'Группа': 'Group stage', '1/8 финала': 'Round of 16',
  '1/4 финала': 'Quarterfinal', '1/2 финала': 'Semifinal', 'Финал': 'Final',
  'За 3 место': 'Third place'
}
const node = (tag, text) => {
  const item = document.createElement(tag)
  item.textContent = text
  return item
}

const preparation = 'Подготовка'
const group = 'Группа'
const stages = [preparation, group, '1/8 финала', '1/4 финала', '1/2 финала', 'За 3 место', 'Финал']

function match(game) {
  const row = document.createElement('li')
  const [year, month, day] = game.start.slice(0, 10).split('-')
  const date = node('time', en ? day + ' ' + new Date(game.start).toLocaleString('en-GB', {
    month: 'short', timeZone: 'Europe/Moscow'
  }) : day + '.' + month)
  date.dateTime = [year, month, day].join('-')
  const tag = game.opponent.replace(/^\[|\]$/g, '')
  const result = node('strong', game.score ? game.score.join(':') : (en ? 'Scheduled' : 'По плану'))
  if (game.score) result.setAttribute('aria-label', (en ? 'GDM score ' : 'Счёт GDM ') + result.textContent)
  else result.className = 'planned'
  row.append(date, node('span', game.type === 'ELO' ? tag + ' (ELO)' : tag), result)
  return row
}

function list(games) {
  const rows = document.createElement('ul')
  rows.className = 'match-lines'
  rows.append(...games.map(match))
  return rows
}

function render(games) {
  const content = document.createDocumentFragment()
  const expanded = new Set(Array.from(root.querySelectorAll('details[open]'), el => el.dataset.stage))
  const byStage = new Map(stages.map(stage => [stage, []]))
  for (const game of games) {
    // Older scrims can have no stage. Keep unassigned matches outside the tournament bracket.
    const stage = game.stage || (game.type === 'Scrim' && game.start.slice(0,10) < '2027-01-11' ? preparation : '')
    if (!byStage.has(stage)) byStage.set(stage, [])
    byStage.get(stage).push(game)
  }
  for (const [stage, rows] of byStage) {
    if (!rows.length && stage !== group && stage !== preparation) continue
    const block = document.createElement('section')
    block.className = 'cup-stage'
    const title = stage === group ? 'Групповой этап' : stage
    block.append(node('h3', en ? labels[stage] || 'Other matches' : title || 'Другие матчи'))
    const body = document.createElement('div')
    body.className = 'stage-fork'
    const matches = rows.filter(game => game.type !== 'Scrim')
    if (matches.length) body.append(list(matches))
    else if (stage === group) {
      const empty = node('p', en ? 'No matches scheduled yet.' : 'Матчи пока не назначены.')
      empty.className = 'pending'
      body.append(empty)
    }
    const scrims = rows.filter(game => game.type === 'Scrim')
    if (scrims.length) {
      const details = document.createElement('details')
      details.className = 'practice'
      details.dataset.stage = stage
      details.open = expanded.has(stage)
      details.append(node('summary', (en ? 'Scrims' : 'Тренировки') + ' (' + scrims.length + ')'), list(scrims))
      body.append(details)
    }
    if (body.childElementCount) {
      block.append(body)
      content.append(block)
    }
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
