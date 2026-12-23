'use strict'
const redirect = document.querySelector('#redirect')
if (redirect) {
  const target = new URL(redirect.href)
  if (!target.hash) target.hash = location.hash
  location.replace(target.href)
} else {
  startReader()
}

function startReader() {
  const zh = document.documentElement.lang === 'zh-CN'
  const select = selector => document.querySelector(selector)
  const overlay = select('dialog')
  const frame = select('.view')
  const shots = Array.from(document.querySelectorAll('a.shot'))
  let current = 0

  function zoom(full) {
    frame.classList.toggle('full', full)
    select('#zoom').textContent = full ? (zh ? '适应窗口' : 'Fit') : (zh ? '放大' : 'Zoom in')
    frame.scrollTo(0, 0)
  }

  function show(index) {
    current = (index + shots.length) % shots.length
    const photo = new Image()
    photo.src = shots[current].href
    photo.alt = shots[current].querySelector('img').alt
    photo.onclick = () => zoom(!frame.classList.contains('full'))
    frame.replaceChildren(photo)
    select('#count').textContent = (current + 1) + ' / ' + shots.length
    select('#description').textContent = photo.alt
    if (!overlay.open) overlay.showModal()
    zoom(false)
  }

  shots.forEach((shot, index) => {
    shot.addEventListener('click', event => {
      if (!overlay.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      show(index)
    })
  })
  select('#prev').onclick = () => show(current - 1)
  select('#next').onclick = () => show(current + 1)
  select('#zoom').onclick = () => zoom(!frame.classList.contains('full'))
  select('#close').onclick = () => overlay.close()
  overlay.onclose = () => frame.replaceChildren()
  overlay.onclick = event => { if (event.target === overlay) overlay.close() }
  overlay.onkeydown = event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      show(current + (event.key === 'ArrowRight' ? 1 : -1))
    }
  }

  for (const quote of document.querySelectorAll('.prompt')) {
    const button = document.createElement('button')
    const label = zh ? '复制消息' : 'Copy message'
    button.textContent = label
    button.setAttribute('aria-live', 'polite')
    const paragraph = quote.querySelector('p')
    quote.append(button)
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(paragraph.innerText)
        button.textContent = zh ? '已复制' : 'Copied'
      } catch {
        const range = document.createRange()
        range.selectNodeContents(paragraph)
        const selection = window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        button.textContent = zh ? '已选中，按 ⌘C 复制' : 'Selected. Press ⌘C to copy'
      }
      setTimeout(() => { button.textContent = label }, 3000)
    }
  }

  // Markdown stays readable without JavaScript. On the web, fold optional tips.
  for (const heading of document.querySelectorAll('main h4')) {
    const details = document.createElement('details')
    details.className = 'extra'
    const summary = document.createElement('summary')
    summary.id = heading.id
    summary.append(...heading.childNodes)
    heading.replaceWith(details)
    details.append(summary)
    while (details.nextElementSibling) {
      const next = details.nextElementSibling
      if (next.matches('h2,h3,h4,footer') || next.matches('p:last-of-type') && next.firstElementChild?.matches('a')) break
      details.append(next)
    }
  }
  function reveal() {
    const tip = select(':target')?.closest('details.extra')
    if (tip) tip.open = true
  }
  reveal()
  window.addEventListener('hashchange', reveal)

  const contents = select('.outline')
  if (contents) {
    contents.onclick = event => { if (event.target.closest('a')) contents.open = false }
    const sections = [...document.querySelectorAll('main h2[id]')]
    const links = [...document.querySelectorAll('aside .contents a')]
    function highlight() {
      const active = sections.filter(h => h.getBoundingClientRect().top < 150).pop()
      links.forEach((a, i) => {
        if (sections[i] === active) a.setAttribute('aria-current', 'location')
        else a.removeAttribute('aria-current')
      })
    }
    highlight()
    window.addEventListener('scroll', highlight, { passive: true })
  }
}
