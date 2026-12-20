addEventListener('load', () => {
  if (!document.querySelector('#list .ship')) {
    document.querySelector('.calc').hidden = true
    document.getElementById('failure').hidden = false
  }
})
