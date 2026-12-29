// Only in-page navigation belongs to the embedded homepage.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]')
  if (!link) return
  const href = link.getAttribute('href')
  if (href.startsWith('#')) return
  event.preventDefault()
  event.stopImmediatePropagation()
}, true)
document.addEventListener('submit', event => {
  event.preventDefault()
  event.stopImmediatePropagation()
}, true)
document.querySelectorAll('form').forEach(form => form.inert = true)
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') parent.postMessage('close-homepage', '*')
})

