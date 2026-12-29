const find = (selector) => document.querySelector(selector)
const all = (selector) => [...document.querySelectorAll(selector)]
const clamp = (x) => Math.min(1, Math.max(0, x))
const mix = (a, b, t) => a + (b - a) * t
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const lenis = new Lenis({ lerp: 0.16, smoothWheel: !reduced, autoRaf: false })
const stops = {
  home: 0,
  about: 1.4,
  story: 3.6,
  work: 7.6,
  print: 11.3,
  services: 18.3,
  contact: 19.3,
}
const names = ['MBizAPI', 'Super Springs', 'Veltrix Springs']
const sources = ['m.jpg', 's.jpg', 'v.jpg']
const pages = [
  'Cover',
  'Compression springs',
  'Tension springs',
  'Cover',
  'Automotive springs',
  'Retaining rings',
]
const services = [
  [
    'Website Design',
    'I design responsive layouts around what visitors need to see first.',
    sources[0],
  ],
  [
    'Web Development',
    'I build interactive websites, product selectors and searchable catalogues.',
    sources[2],
  ],
  [
    'Brochure & Catalogue Design',
    'I organise product ranges, specifications and diagrams into readable spreads.',
    'v1.webp',
  ],
  [
    'Visual & Print Design',
    'I use image direction, type and layout to connect printed materials with a brand’s digital presence.',
    's1.webp',
  ],
]
const modal = find('dialog')
const cursor = find('#cursor')
const strip = find('#strip')
const chapters = all('main > *')
const articles = all('article')
const words = all('h1 span')
const digits = all('output span')
const letters = [...find('footer h2').textContent]
find('footer h2').replaceChildren(
  ...letters.map((letter) => {
    const span = document.createElement('span')
    span.textContent = letter
    return span
  }),
)
all('time').forEach((el) => (el.textContent = new Date().getFullYear()))
words.forEach((word) => (word.innerHTML = '<b>' + word.textContent + '</b>'))

function enlarge(src, title, origin) {
  const photo = modal.querySelector('img')
  photo.src = src
  photo.alt = title
  modal.showModal()
  lenis.stop()
  cursor.textContent = ''
  if (!reduced)
    photo.decode().then(() => {
      if (!modal.open) return
      const box = photo.getBoundingClientRect()
      gsap.fromTo(
        photo,
        {
          x: origin.x + origin.width / 2 - innerWidth / 2,
          y: origin.y + origin.height / 2 - innerHeight / 2,
          scale: origin.width / box.width,
        },
        {
          x: 0,
          y: 0,
          scale: 1,
          duration: 0.55,
          ease: 'power3.out',
          overwrite: true,
        },
      )
    })
}
modal.onclick = (e) => {
  if (e.target.tagName === 'IMG') modal.classList.toggle('zoom')
  else modal.close()
}
modal.onclose = () => {
  modal.classList.remove('zoom')
  lenis.start()
}
const sheetButtons = pages.map((page, i) => {
  const key = (i < 3 ? 'v' : 's') + (i % 3)
  const title = (i < 3 ? names[2] : names[1]) + ' — ' + page
  const button = document.createElement('button')
  button.innerHTML = '<img alt="' + title + '" src="' + key + '.webp">'
  button.onclick = () =>
    enlarge(key + '-full.webp', title, button.getBoundingClientRect())
  find('.wheel').append(button)
  return button
})
services.forEach(([name, copy, img], i) => {
  const button = document.createElement('button')
  button.className = 'service'
  button.setAttribute('aria-expanded', 'false')
  button.innerHTML =
    '<span><small>0' +
    (i + 1) +
    '</small>' +
    name +
    '<small>+</small></span><div><p>' +
    copy +
    '</p><img src="' +
    img +
    '" alt=""></div>'
  button.onclick = () => {
    const expand = button.ariaExpanded !== 'true'
    all('.service').forEach((row) => {
      const open = row === button && expand
      row.ariaExpanded = String(open)
      row.querySelector('small:last-child').textContent = open ? '−' : '+'
    })
  }
  find('#rows').append(button)
})
// Map the editor and the remaining workspace separately for reversible navigation.
const studioSpan = 1.55
const studioStart = 1.4
const editorEnd = 0.285
const sceneLengths = [studioSpan * editorEnd, studioSpan * (1 - editorEnd)]
const scrollLengths = [2.5 * editorEnd, 5 * (1 - editorEnd)]
function remapStudio(value, from, to) {
  let distance = value - studioStart
  if (distance <= 0) return value
  let result = studioStart
  for (let i = 0; i < from.length; i++) {
    if (distance <= from[i]) return result + (distance * to[i]) / from[i]
    result += to[i]
    distance -= from[i]
  }
  return result + distance
}
const travel = (t) => remapStudio(t, sceneLengths, scrollLengths)
const desk = createWorkspace(reduced, (progress) =>
  go(studioStart + progress * studioSpan),
)

let unit,
  cardWidth,
  position = 0,
  velocity = 0,
  hover = 0,
  goal = 0,
  dirty = true,
  draw
let activePage = -1,
  activeProject = -1
const projectTime = (i) => 7.6 + 1.25 * i
const intro = createMega({
  reduced,
  resizePage: resize,
  unitHeight: () => unit,
  scrollToUnit: (distance, immediate = false) =>
    lenis.scrollTo(distance * unit, {
      immediate: immediate || reduced,
      duration: 1.35,
    }),
})
function resize() {
  if (reduced) {
    unit = innerHeight
    intro.measure()
    lenis.resize()
    cardWidth = Math.min(innerWidth * 0.72, innerHeight * 0.75)
    dirty = true
    return
  }
  const fraction = unit ? scrollY / unit : null
  unit = innerHeight * (innerWidth < 700 ? 0.82 : 1)
  intro.measure()
  document.body.style.height =
    Math.ceil(unit * (intro.length + travel(stops.contact)) + innerHeight) +
    'px'
  cardWidth = Math.min(
    innerWidth * (innerWidth < innerHeight ? 0.79 : 0.465),
    innerHeight * 0.82,
  )
  lenis.resize()
  if (fraction !== null) lenis.scrollTo(fraction * unit, { immediate: true })
  dirty = true
}
resize()
addEventListener('resize', resize)
function go(t, instant = false) {
  if (reduced) {
    if (t >= 7.6 && t <= 10.1) {
      position = (t - 7.6) / 1.25
      dirty = true
      if (t !== stops.work || instant) return
    }
    const key = Object.keys(stops).find((key) => stops[key] === t)
    if (key) find('#' + key).scrollIntoView()
    return
  }
  lenis.scrollTo((intro.length + travel(t)) * unit, {
    immediate: instant || reduced,
    duration: instant ? 0 : 1.25,
    easing: (x) => 1 - (1 - x) ** 4,
  })
}
all('a[href^="#"]').forEach(
  (a) =>
    (a.onclick = (e) => {
      e.preventDefault()
      go(stops[a.hash.slice(1)])
    }),
)
const website = find('#website')
const frame = website.querySelector('iframe')
const homepages = ['mbizapi', 'super-springs', 'veltrix']
function openSite(i, offset = 0) {
  if (website.open) return
  find('#site-name').textContent = names[i] + ' / Homepage preview'
  frame.title = names[i] + ' homepage'
  frame.src = 'previews/' + homepages[i] + '/index.html'
  lenis.stop()
  cursor.textContent = ''
  website.showModal()
  if (!reduced)
    gsap.fromTo(
      website,
      {
        x: offset,
        scale: cardWidth / website.offsetWidth,
      },
      { x: 0, scale: 1, duration: 0.48, ease: 'power3.out', overwrite: true },
    )
}
website.querySelector('button').onclick = () => website.close()
website.onclick = (event) => {
  if (event.target === website) website.close()
}
window.addEventListener('message', (event) => {
  if (event.source === frame.contentWindow && event.data === 'close-homepage')
    website.close()
})
website.onclose = () => {
  frame.removeAttribute('src')
  lenis.start()
}
find('#project').onclick = () => openSite(activeProject)
find('.legend button').onclick = () => go(projectTime(activeProject - 1))
find('.legend button:last-child').onclick = () =>
  go(projectTime(activeProject + 1))
find('#browse').onclick = () =>
  go(activePage === 5 ? stops.services : 13.1 + 0.8 * (activePage + 1))
let drag
strip.onpointerdown = (e) => {
  if (!e.isPrimary) return
  strip.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, at: position, moved: false }
}
strip.onpointermove = (e) => {
  if (!drag) return
  const delta = (drag.x - e.clientX) / cardWidth
  if (Math.abs(delta) > 0.012) drag.moved = true
  if (drag.moved) go(projectTime(2 * clamp((drag.at + delta) / 2)), true)
}
strip.onpointercancel = () => (drag = null)
strip.onpointerup = (e) => {
  if (!drag) return
  if (drag.moved) {
    const delta = (drag.x - e.clientX) / cardWidth
    go(projectTime(Math.round(2 * clamp((drag.at + delta * 1.45) / 2))))
  } else {
    const x = e.clientX - innerWidth / 2
    const index = Math.round(position + x / cardWidth)
    const offset = (index - position) * cardWidth
    if (reduced && (index < 0 || index > 2)) {
      drag = null
      return
    }
    if (Math.abs(e.clientY - innerHeight / 2) < cardWidth * 0.42)
      openSite((index + 3) % 3, offset)
  }
  drag = null
}
strip.onpointerenter = () => (goal = reduced ? 0 : 1)
strip.onpointerleave = () => (goal = 0)
if (!reduced && matchMedia('(pointer:fine)').matches) {
  addEventListener('pointermove', (e) => {
    gsap.set(cursor, { x: e.clientX + 15, y: e.clientY + 15 })
    cursor.textContent = strip.contains(e.target)
      ? 'Drag ↔'
      : e.target.closest('.wheel')
        ? 'View ↗'
        : ''
    if (scrollY >= intro.length * unit && scrollY < (intro.length + 1) * unit)
      gsap.to('#face', {
        '--parallax': 10 * (e.clientX / innerWidth - 0.5) + 'px',
        duration: 0.7,
        overwrite: 'auto',
      })
  })
  all('nav a:not(.logo),footer a').forEach((a) => {
    a.dataset.label = a.textContent
    const label = document.createElement('span')
    label.textContent = a.textContent
    a.replaceChildren(label)
    a.onpointermove = (e) =>
      gsap.to(a, {
        x: (e.offsetX - a.offsetWidth / 2) * 0.18,
        y: (e.offsetY - a.offsetHeight / 2) * 0.25,
        duration: 0.28,
        overwrite: true,
      })
    a.onpointerleave = () => gsap.to(a, { x: 0, y: 0, duration: 0.35 })
  })
}

// All scene coordinates are measured in viewport travel units.
function render(t) {
  if (reduced) t = 7.6 + position * 1.25
  const phase = (start, end) => {
    const p = clamp((t - start) / (end - start))
    return p * p * (3 - 2 * p)
  }
  const bounds = [
    [0, 1.4],
    [0, 3.65],
    [2.95, 7.55],
    [6.6, 11.3],
    [10.1, 18.3],
    [17.1, 19.3],
    [18.3, 20],
  ]
  if (!reduced)
    chapters.forEach((chapter, i) => {
      const visible = t >= bounds[i][0] && t <= bounds[i][1]
      chapter.style.visibility = visible ? 'visible' : 'hidden'
      chapter.inert = !visible
    })
  const entry = phase(0, 1.4)
  if (t <= 1.4) {
    words.forEach((word, i) => {
      const sign = [-1, 1, -1, -1, 1, -1, 1][i]
      word.style.transform =
        'translate(' +
        sign * entry * (reduced ? 0 : 15 + i * 3) +
        'vw,' +
        -entry * (i < 2 ? 85 : 60) +
        'vh)'
    })
    find('#face').style.bottom = entry * 80 + '%'
    find('header').style.transform = 'translateY(' + -entry * 20 + '%)'
  }
  if (t <= 3.65) {
    const rise = phase(2.95, 3.65)
    const scene = find('#about')
    scene.style.transform = 'translateY(' + 100 * (1 - entry - rise) + '%)'
    find('.desk').style.transform = 'translateY(' + (1 - entry) * 14 + '%)'
    find('.profile h2').style.clipPath =
      'inset(0 0 ' + 100 * (1 - phase(0.48, 1.27)) + '%)'
    desk(clamp((t - studioStart) / studioSpan), entry)
  }
  if (t >= 2.95 && t <= 7.55) {
    const step = phase(3.72, 4.46) + phase(4.68, 5.42) + phase(5.64, 6.38)
    find('#story').style.transform =
      'translateY(' + 100 * (1 - phase(2.95, 3.65) - phase(6.6, 7.55)) + '%)'
    find('.ghost').style.transform = 'translateX(' + (40 - step * 26) + 'vw)'
    articles.forEach((a, i) => {
      const distance = i - step
      a.style.transform = 'translateX(' + distance * 111 + 'vw)'
      a.inert = Math.abs(distance) > 0.5
      a.querySelector('h2').style.clipPath =
        'inset(0 0 ' + clamp(distance) * 90 + '% 0)'
      a.lastElementChild.style.transform = 'translateX(' + distance * 22 + 'vw)'
    })
  }
  if (t >= 6.6 && t <= 11.3) {
    const exit = phase(10.1, 11.3)
    const enter = phase(6.6, 7.54)
    find('#work').style.transform = 'translateY(' + 100 * (1 - enter) + '%)'
    find('#work h2').style.opacity = find('.legend').style.opacity =
      1 - phase(10.1, 10.65)
    strip.style.transform =
      'translateY(' +
      ((1 - enter) * 40 - exit * 70) +
      '%) scale(' +
      (1 - 0.62 * exit) +
      ')'
    position = 2 * clamp((t - 7.6) / 2.5)
    const index = Math.round(position)
    if (activeProject !== index) {
      activeProject = index
      find('#project').textContent =
        '0' + (index + 1) + ' / ' + names[index] + ' ↗'
      find('.legend button').disabled = index === 0
      find('.legend button:last-child').disabled = index === 2
    }
    draw?.(position, cardWidth, velocity, hover)
  }
  if (t >= 10.1 && t <= 18.3) renderPrint(t, phase)
  if (!reduced && t >= 17.1) {
    const exit = phase(18.3, 19.3)
    find('#services').style.transform =
      'translateY(' + 100 * (1 - phase(17.1, 18.3) - exit * 0.38) + '%)'
    find('#services h2').style.clipPath =
      'inset(0 0 ' + 100 * (1 - phase(17.2, 18.1)) + '% 0)'
    find('footer').style.transform = 'translateY(' + 100 * (1 - exit) + '%)'
    all('footer h2 span').forEach(
      (span, i) =>
        (span.style.transform =
          'translateY(' +
          110 * (1 - phase(18.48 + i * 0.045, 18.94 + i * 0.045)) +
          '%)'),
    )
  }
}

function renderPrint(t, phase) {
  const enter = phase(10.1, 11.3)
  const unfold = phase(11.68, 13.1)
  const current = 5 * clamp((t - 13.1) / 4)
  const frame = find('#print')
  const w = innerWidth,
    h = innerHeight
  const radius = Math.min(w * 0.345, h * 0.327)
  const base = radius * 0.58
  frame.style.setProperty('--fill', phase(10.45, 11.29))
  frame.style.transformOrigin = '50% 50%'
  find('#print h2').style.opacity = phase(10.66, 11.25)
  find('#browse').style.visibility = enter > 0.97 ? 'inherit' : 'hidden'
  frame.style.transform = 'translateY(' + -100 * phase(17.1, 18.3) + '%)'
  find('#print h2').style.clipPath = 'inset(' + 50 * unfold + '% 0)'
  sheetButtons.forEach((page, i) => {
    const angle = (i * Math.PI) / 3 + (1.6 * (t - 11.3)) / 3
    const distance = i - current
    const arc = (1 - unfold) * angle
    const x =
      Math.sin(angle + unfold * 1.5) * radius * (1 - unfold) +
      (1 - enter) * (i - 2.5) * cardWidth * 0.32
    const y =
      mix(-Math.cos(angle) * radius, distance * h * 0.602, unfold) +
      (1 - enter) * (h + Math.sin(i) * radius * 0.4)
    const focus = 1 - clamp(Math.abs(distance))
    const width = mix(
      base,
      Math.min(w * 0.72, h * (0.267 + 0.16 * focus)),
      unfold,
    )
    page.style.width = width + 'px'
    page.style.transform =
      'translate3d(' +
      x +
      'px,' +
      y +
      'px,' +
      -45 * unfold * (1 - focus) +
      'px) rotateZ(' +
      arc +
      'rad) rotateX(' +
      (16 * (1 - unfold) + distance * unfold * 6) +
      'deg) scale(' +
      (0.45 + 0.55 * enter) +
      ')'
    page.inert = unfold > 0.8 && Math.abs(distance) > 0.5
  })
  const next = unfold < 0.8 ? -1 : Math.round(current)
  if (next !== activePage) {
    activePage = next
    find('#label').innerHTML =
      next < 0 ? '' : (next < 3 ? names[2] : names[1]) + '<br>' + pages[next]
    find('#number').textContent = next < 0 ? '' : '0' + (next + 1) + ' / 06'
    find('#browse').textContent = next === 5 ? 'Services ↓' : 'Browse pages ↓'
  }
}
const maps = textures.map((src) => {
  const image = new Image()
  image.src = src
  return image
})
let ready = 0,
  loaded = false,
  previous = -1
const critical = [
  document.fonts.ready,
  find('#face img').decode(),
  find('.poster img').decode(),
  Promise.all(maps.map((image) => image.decode())).then(() => {
    const canvas = find('#strip canvas')
    try {
      draw = createRibbon(canvas, maps)
    } catch {
      const fallback = document.createElement('canvas')
      canvas.replaceWith(fallback)
      draw = flatRibbon(fallback, maps)
    }
    dirty = true
  }),
]
critical.forEach((task) => task.catch(() => {}).then(() => ready++))
const places = [100, 10, 1]
digits.forEach((digit, i) => {
  digit.textContent = Array.from(
    { length: 100 / places[i] + 1 },
    (_, n) => n % 10,
  ).join('\n')
})
let progress = 0,
  elapsed = 0
function loading(dt) {
  elapsed += dt
  if (reduced || scrollY > 1) {
    loaded = true
    intro.start(true)
    return
  }
  const target = Math.min(ready / critical.length, elapsed / 1150)
  progress = Math.min(target, progress + dt / 650)
  find('#seed').setAttribute(
    'width',
    32 + 38 * Math.sin(Math.PI * clamp(progress * 4)),
  )
  find('#seed').style.opacity = 1 - clamp((progress - 0.12) * 8)
  find('#draw path').style.strokeDashoffset =
    1 - clamp((progress - 0.08) / 0.92)
  digits.forEach((digit, i) => {
    const step = places[i]
    const count = progress * 100
    const row = Math.floor(count / step)
    const roll = clamp(1 - ((row + 1) * step - count) / Math.min(step, 5))
    digit.style.transform =
      'translateY(' + (0.015 - 0.75 * (row + roll)) + 'em)'
  })
  if (progress === 1) {
    loaded = true
    intro.start(false)
  }
}
gsap.ticker.lagSmoothing(0)
gsap.ticker.add((time, delta) => {
  lenis.raf(time * 1000)
  if (!loaded) loading(delta)
  if (loaded) intro.tick(delta)
  const portfolioPosition = Math.max(0, scrollY / unit - intro.length)
  const t = reduced
    ? 0
    : remapStudio(portfolioPosition, scrollLengths, sceneLengths)
  const moving = t !== previous
  const distance = reduced ? 0 : Math.min(1, Math.max(-1, (t - previous) * 22))
  velocity = mix(velocity, distance, 0.25)
  hover = mix(hover, goal, 0.17)
  const settling =
    t > 6.6 &&
    t < 11.3 &&
    (Math.abs(velocity) > 0.001 || Math.abs(hover - goal) > 0.001)
  if (moving || dirty || settling) render(t)
  previous = t
  dirty = false
})
