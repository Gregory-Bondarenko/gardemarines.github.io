const english = document.documentElement.lang === 'en'
// Add stages in playing order. Each match or practice has date, opponent and result strings.
// Until a match is played, use its start time with time zone for result.
const stages = [
  { title: english ? 'Tournament matches' : 'Турнирные матчи', matches: [], practice: [] }
];

function matchList(games, emptyText) {
  const list = document.createElement('ul');
  list.className = 'match-lines';
  if (!games.length) {
    const placeholder = document.createElement('li');
    placeholder.className = 'pending';
    placeholder.textContent = emptyText;
    list.append(placeholder);
  }
  for (const game of games) {
    const row = document.createElement('li');
    for (const [tag, value] of [['time', game.date], ['span', game.opponent], ['strong', game.result]]) {
      const field = document.createElement(tag);
      field.textContent = value;
      row.append(field);
    }
    list.append(row);
  }
  return list;
}

for (const stage of stages) {
  const section = document.createElement('section');
  section.className = 'cup-stage';
  const heading = document.createElement('h3');
  heading.textContent = stage.title;
  const fork = document.createElement('div');
  fork.className = 'stage-fork';
  const details = document.createElement('details');
  details.className = 'practice';
  const summary = document.createElement('summary');
  summary.textContent = (english ? 'Scrims' : 'Тренировки') + (stage.practice.length ? ' (' + stage.practice.length + ')' : '');
  details.append(summary, matchList(stage.practice, (english ? 'No scrims scheduled yet.' : 'Даты тренировок пока не назначены.')));
  fork.append(matchList(stage.matches, (english ? 'Dates and opponents will be announced after the draw.' : 'Даты и соперники появятся после жеребьёвки.')), details);
  section.append(heading, fork);
  document.getElementById('stages').append(section);
}
