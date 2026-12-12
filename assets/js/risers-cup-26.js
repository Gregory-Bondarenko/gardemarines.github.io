const road = document.querySelector('.cup-road')
const stages = road.querySelectorAll('.cup-stage')
const first = stages[0]
const final = stages[stages.length - 1]

function highlightJourney() {
  const marker = getComputedStyle(first, '::before')
  const start = first.offsetTop + parseFloat(marker.top) + parseFloat(marker.height) / 2
  const length = final.offsetTop - first.offsetTop
  const top = road.getBoundingClientRect().top + start
  const remaining = document.documentElement.scrollHeight - innerHeight - scrollY
  // On tall screens the final can never reach the usual reading line.
  const cursor = Math.max(innerHeight * 0.65, innerHeight - remaining)
  const progress = Math.min(1, Math.max(0, (cursor - top) / length))
  road.style.setProperty('--start', start + 'px')
  road.style.setProperty('--length', length + 'px')
  road.style.setProperty('--journey', progress)
}

addEventListener('scroll', highlightJourney, {passive:true})
addEventListener('resize', highlightJourney)
addEventListener('load', highlightJourney)
const observer = new ResizeObserver(highlightJourney)
stages.forEach(stage => observer.observe(stage))
observer.observe(document.body)
highlightJourney()
