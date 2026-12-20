(() => {
  const section = document.getElementById('statistics')
  section.querySelectorAll('[data-fill]').forEach(item => item.style.setProperty('--fill', item.dataset.fill))
  const bar = section.querySelector('.switch')
  const buttons = [...bar.querySelectorAll('button')]
  const notes = section.querySelectorAll('.method p')
  const metrics = section.querySelector('.readout')
  const outputs = metrics.querySelectorAll('dd')
  const format = new Intl.NumberFormat(document.documentElement.lang, {
    minimumFractionDigits: 2, maximumFractionDigits: 2
  })
  // Aggregate win rate and K/D only. Weights are individual battle counts.
  const values = [[62.25, 2.28], [62.67, 2.22], [62, 1.97]]
  let active = 1
  let current = values[active]
  let frame

  function underline() {
    const button = buttons[active]
    bar.style.setProperty('--x', button.offsetLeft + 'px')
    bar.style.setProperty('--w', button.offsetWidth + 'px')
  }

  function select(index) {
    active = index
    underline()
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index))
    notes.forEach((note, i) => note.setAttribute('aria-hidden', i !== index))
    cancelAnimationFrame(frame)
    const from = current
    const start = performance.now()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    metrics.setAttribute('aria-busy', 'true')
    function paint(time) {
      const progress = reduced ? 1 : Math.min(1, Math.max(0, (time - start) / 400))
      current = values[index].map((target, i) => target + (from[i] - target) * (1 - progress) ** 3)
      outputs.forEach((output, i) => {
        output.textContent = format.format(current[i]) + (i ? '' : '%')
      })
      if (progress < 1) frame = requestAnimationFrame(paint)
      else metrics.setAttribute('aria-busy', 'false')
    }
    paint(start)
  }

  const observer = new ResizeObserver(underline)
  observer.observe(bar)
  buttons.forEach((button, index) => {
    observer.observe(button)
    button.addEventListener('click', () => select(index))
  })
  underline()
})()
