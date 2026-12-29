function createMega({ reduced, resizePage, scrollToUnit, unitHeight }) {
  const root = document.querySelector('#mega')
  const get = (selector) => root.querySelector(selector)
  const main = document.querySelector('main')
  const logo = document.querySelector('.logo')
  const brand = document.querySelector('#brand')
  const curtain = document.querySelector('#curtain')
  const metal = get('#metal'),
    landing = get('.landing'),
    top = get('.mega-top')
  const discover = get('.discover'),
    skip = get('.skip')
  const vision = get('#vision'),
    pages = [...vision.querySelectorAll('.vision-page')]
  const pool = get('.pool'),
    backdrop = get('.studio-black')
  const ring = get('.hold-ring'),
    stroke = get('circle')
  const canvas = get('#chrome'),
    backup = get('.metal-backup')
  const words = [...main.querySelectorAll('h1 b')]
  const face = main.querySelector('#face')
  const details = [
    ...main.querySelectorAll('nav a:not(.logo),header p,.explore'),
  ]
  const fine = matchMedia('(pointer:fine)').matches && !reduced
  const length = 1.28,
    chapter = 1.15
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const mix = (a, b, x) => a + (b - a) * x
  function ease(x, a = 0, b = 1) {
    const v = clamp((x - a) / (b - a))
    return v * v * (3 - 2 * v)
  }
  const content = pages.map((page) => {
    const title = page.querySelector('h2')
    const lines = title.innerHTML.split('<br>')
    title.innerHTML = lines
      .map((line) => '<span><b>' + line + '</b></span>')
      .join('')
    return [...title.querySelectorAll('b')]
  })
  const frame = { time: 0, mx: 0, my: 0, near: 0, shift: 0 }
  let draw
  try {
    draw = createMetal(canvas)
  } catch (error) {
    console.warn('Metal renderer unavailable', error)
  }
  let state = 'LOADING',
    reveal = 0,
    pressure = 0,
    speed = 0,
    inside = 0
  let story = false,
    index = 0,
    home = length,
    unit,
    navSize,
    navY,
    base
  let pointer = null,
    px = -1,
    py = -1,
    over = false,
    auto = false
  let previousExit = -1,
    pointerVisible = false,
    returningFrom = 0,
    still = false
  function setState(value) {
    if (state === value) return
    state = value
    root.dataset.state = value
  }
  function measure() {
    frame.w = innerWidth
    frame.h = innerHeight
    unit = unitHeight()
    base = Math.min(
      innerWidth *
        (innerWidth <= 700 || innerWidth < innerHeight ? 0.63 : 0.355),
      innerHeight * 0.64,
    )
    navSize = logo.offsetWidth
    navY = logo.parentNode.offsetHeight / 2 / innerHeight
    root.style.setProperty('--size', base + 'px')
    if (reduced) {
      home = (story ? 2 * chapter : 0) + 1
      document.querySelector('#mega-space').style.height = home * unit + 'px'
    }
    previousExit = -1
    still = false
  }
  function setStory(open) {
    story = open
    home = length + (open ? 2 * chapter + 0.28 : 0)
    resizePage()
    skip.textContent = open ? 'Portfolio ↘' : 'Skip Intro ↘'
    if (open) {
      setState('BREAKTHROUGH')
      pointer = null
      auto = false
      landing.inert = true
      vision.style.visibility = 'visible'
      vision.inert = false
      if (
        document.activeElement === metal ||
        document.activeElement === discover
      )
        get('.next').focus({ preventScroll: true })
    } else {
      setState('RETURNING')
      landing.inert = false
      vision.inert = true
      metal.focus({ preventScroll: true })
    }
  }
  function leave() {
    if (story) {
      returningFrom = Math.min(2, scrollY / unit / chapter)
      scrollToUnit(0, true)
      setStory(false)
    } else cancel()
  }
  function portfolio() {
    cancel()
    scrollToUnit(home)
  }
  function step(direction) {
    if (index === 2 && direction === 1) portfolio()
    else scrollToUnit(Math.max(0, index + direction) * chapter)
  }
  function begin(activate) {
    if (story || inside > 0 || scrollY > unit * 0.15 || state === 'LOADING')
      return
    if (scrollY > 0) scrollToUnit(0, true)
    auto = activate
    speed = 0
    setState('HOLDING')
  }
  function cancel() {
    pointer = null
    auto = false
    if (state === 'HOLDING') setState('CANCELLING')
  }
  function move(e) {
    px = e.clientX
    py = e.clientY
    pointerVisible = e.pointerType !== 'touch'
    over = e.target === metal
    if (
      pointer !== null &&
      e.pointerType === 'touch' &&
      Math.abs(py - startY) > 12
    )
      cancel()
  }
  let startY = 0
  if (matchMedia('(pointer:coarse)').matches)
    discover.querySelector('span').textContent = 'Press and hold to discover'
  root.addEventListener('pointermove', move)
  root.addEventListener('pointerleave', () => {
    pointerVisible = false
    over = false
  })
  metal.oncontextmenu = (e) => e.preventDefault()
  metal.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    startY = e.clientY
    move(e)
    pointer = e.pointerId
    metal.setPointerCapture(pointer)
    begin(false)
  }
  metal.onpointerup =
    metal.onpointercancel =
    metal.onlostpointercapture =
      (e) => {
        if (pointer === e.pointerId) cancel()
      }
  metal.onclick = (e) => {
    if (e.detail === 0) begin(true)
  }
  discover.onclick = () => begin(true)
  window.addEventListener('blur', cancel)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancel()
  })
  skip.onclick =
    get('.mega-base button').onclick =
    get('.meet').onclick =
      portfolio
  get('.close').onclick = get('.return').onclick = leave
  get('.prev').onclick = () => step(-1)
  get('.next').onclick = () => step(1)
  window.addEventListener('keydown', (e) => {
    if (root.hidden || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'Escape') {
      leave()
      return
    }
    const dir = {
      ArrowDown: 1,
      ArrowRight: 1,
      PageDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
      PageUp: -1,
    }[e.key]
    if (dir && story) {
      e.preventDefault()
      step(dir)
    } else if (dir === 1 && !story) {
      e.preventDefault()
      portfolio()
    }
  })
  function start(immediate) {
    reveal = immediate || reduced ? 2.3 : 0
    setState('INTRO_REVEAL')
    if (immediate || reduced) {
      brand.remove()
      curtain.remove()
    }
  }
  function hero(exit) {
    if (previousExit === exit) return
    previousExit = exit
    if (reduced) {
      logo.style.visibility = 'inherit'
      return
    }
    const done = exit === 1
    main.inert = !done
    logo.style.visibility = done ? 'inherit' : 'hidden'
    words.forEach((word, i) => {
      word.style.transform = done
        ? ''
        : 'translateY(' +
          110 * (1 - ease(exit, 0.72 + i * 0.018, 0.89 + i * 0.018)) +
          '%)'
    })
    face.style.clipPath = done
      ? ''
      : 'inset(0 0 ' + 100 * (1 - ease(exit, 0.55, 0.91)) + '% 0)'
    details.forEach(
      (item, i) =>
        (item.style.opacity = done
          ? ''
          : ease(exit, 0.68 + i * 0.015, 0.89 + i * 0.015)),
    )
  }
  function narrative(at, exit) {
    if (!story && inside === 0) {
      vision.style.visibility = 'hidden'
      return
    }
    index = Math.min(2, Math.round(at))
    const counter = get('.vision-controls span')
    const label = '0' + (index + 1) + ' / 03'
    if (counter.textContent !== label) counter.textContent = label
    get('.prev').disabled = index === 0
    get('.next').setAttribute(
      'aria-label',
      index === 2 ? 'Meet the designer' : 'Next scene',
    )
    vision.style.setProperty(
      '--focus',
      100 * ease(at, 0, 1) * (1 - ease(at, 1, 2)) + '%',
    )
    vision.style.opacity = ease(inside, .48, .9) * (1 - ease(exit, 0, 0.22))
    pages.forEach((page, i) => {
      const delta = i - at
      const show =
        ease(inside, .48, .94) * (1 - ease(Math.abs(delta), 0.13, 0.58))
      page.inert = index !== i
      page.style.opacity = show
      page.style.transform = reduced ? '' : 'translateY(' + delta * 16 + 'vh)'
      content[i].forEach((line, j) => {
        const mask = ease(show, 0.06 * j, 0.86 + 0.06 * j)
        line.style.transform =
          'translateY(' + (delta < 0 ? -1 : 1) * 110 * (1 - mask) + '%)'
      })
    })
  }
  function tick(ms) {
    const travel = scrollY / unit
    const end = reduced ? home : home - length
    const exit = reduced
      ? Number(travel >= home - 0.001)
      : clamp((travel - end) / (length - 0.001))
    if (exit === 1 && root.hidden && previousExit === 1) return
    hero(exit)
    if (exit === 1) {
      if (!root.hidden) {
        root.hidden = true
        cancel()
        pressure = story ? 1 : 0
        inside = story ? 1 : 0
        setState('PORTFOLIO')
        if (curtain.isConnected) {
          curtain.remove()
          brand.remove()
        }
      }
      return
    }
    if (document.hidden) return
    root.hidden = false
    const dt = Math.min(0.1, ms / 1000)
    if (!reduced) frame.time += dt
    reveal = exit > 0 ? 2.3 : Math.min(2.3, reveal + dt)
    if (travel > 0.003 && state === 'HOLDING') cancel()
    if (state === 'HOLDING') {
      pressure = clamp(pressure + dt / (auto ? 0.75 : 1.58))
      if (pressure === 1) setStory(true)
    }
    if (story) {
      inside = reduced ? 1 : clamp(inside + dt * .95)
      if (inside === 1 && exit === 0) setState('VISION')
    } else if (inside > 0) {
      inside = reduced ? 0 : clamp(inside - dt * 1.65)
      if (!inside) setState('CANCELLING')
    } else if (state !== 'HOLDING') {
      // Analytic damped spring, stable even when the frame rate varies.
      const decay = Math.exp(-10 * dt)
      const c = Math.cos(8 * dt),
        s = Math.sin(8 * dt)
      const next = decay * (pressure * c + ((speed + 10 * pressure) * s) / 8)
      speed = decay * (speed * c - ((10 * speed + 164 * pressure) * s) / 8)
      pressure = next
      if (Math.abs(speed) + Math.abs(pressure) < 0.002) {
        pressure = speed = 0
        if (reveal >= 1.6 && exit === 0) setState(over ? 'HOVER' : 'IDLE')
      }
    }
    if (exit > 0) setState('PORTFOLIO_TRANSITION')
    const at = story
      ? Math.min(2, travel / chapter)
      : returningFrom * ease(inside, 0.18, 1)
    const opening = ease(reveal, 0.31, 1.77)
    const settle = ease(exit, 0, 0.38)
    const dock = ease(exit, 0.4, 0.92)
    const h = clamp(pressure)
    const world = ease(inside)
    const finish = ease(at, 1.1, 2)
    const rest = (1 - settle) * (1 - h) * opening
    const follow = 1 - Math.exp(-5 * dt)
    const mx = ((px - frame.w / 2) * 2) / base,
      my = ((frame.h * 0.45 - py) * 2) / base
    if (reduced) pointerVisible = false
    frame.mx = mix(frame.mx, pointerVisible ? mx : 0, follow)
    frame.my = mix(frame.my, pointerVisible ? my : 0, follow)
    frame.near = mix(
      frame.near,
      pointerVisible ? 1 - ease(Math.hypot(mx, my), 0.4, 1.55) : 0,
      follow,
    )
    const t = frame.time
    const sensitivity = 0.085 + 0.075 * frame.near
    const zoom = reduced ? 0 : ease(h, .53, 1)
    const passage = zoom * (1 - world)
    const wide = frame.w > frame.h
    const worldScale = mix(
      4.7,
      wide ? 0.92 : Math.min(0.6, (frame.h * 0.16) / base),
      finish,
    )
    const scale = reduced
      ? 1
      : 1 +
        pressure * .36 +
        1.1 * h ** 4 +
        passage ** 3 * Math.max(9, (3.8 * frame.w) / base, (3.2 * frame.h) / base)
    const size = mix(Math.min(frame.w * 0.32, 180), base, opening)
    frame.size = mix(
      size *
        (mix(scale, worldScale, world) +
          0.22 * Math.sin(Math.PI * ease(exit, 0, 0.52))),
      navSize,
      dock,
    )
    const plunge = (passage * frame.size) / 230
    frame.y = mix(
      mix(0.5, 0.45, opening) -
        (plunge * 23) / frame.h +
        rest * 0.005 * Math.sin(t * 0.95) +
        world * (wide ? 0 : mix(0.11, -0.26, finish)),
      navY,
      dock,
    )
    frame.shift =
      ((-plunge * 10) / frame.w +
        rest * frame.mx * 0.018 * frame.near +
        world *
          (wide
            ? mix(0.9 - 0.95 * ease(at, 0, 1), 0.52, finish)
            : 0.48 * (1 - finish))) *
      (1 - dock)
    frame.pitch =
      rest *
        (0.135 +
          0.058 * Math.cos(t * 0.53) -
          sensitivity * Math.tanh(frame.my)) +
      world * (0.49 - 0.52 * finish + 0.17 * frame.my * frame.near) * (1 - dock)
    frame.yaw =
      rest *
        (-0.225 +
          0.082 * Math.sin(t * 0.48) -
          sensitivity * Math.tanh(frame.mx)) +
      world *
        (0.57 +
          Math.sin(t * 0.36) * 0.1 +
          Math.tanh(frame.mx) * 0.24 -
          0.76 * finish) *
        (1 - dock)
    frame.depth = ease(reveal, 0.3, 1.04) * (1 - ease(exit, 0.26, 0.7))
    frame.hold = reduced ? 0 : h * (1 - world)
    frame.inside = world * (1 - finish)
    // The second leg of the dive continues through the metal after commitment.
    frame.dive = reduced ? 0 : (h + inside * .62) * (1 - settle)
    frame.chrome = ease(reveal, 0.6, 1.56) * (1 - ease(exit, 0.19, 0.49))
    frame.flat = ease(exit, 0.39, 0.54)
    const stationary = reduced && state === 'IDLE' && !inside && pressure === 0
    if (still && stationary && previousExit === 0) return
    still = stationary
    const rendered = draw && draw(frame)
    backup.toggleAttribute('hidden', !!rendered)
    if (!rendered) {
      backup.style.cssText =
        'width:' +
        frame.size +
        'px;left:' +
        (frame.shift + 1) * 50 +
        '%;top:' +
        frame.y * 100 +
        '%;color:' +
        (exit > 0.53 ? '#101114' : 'white') +
        ';opacity:' +
        (1 - world * 0.83)
    }
    if (curtain.isConnected) {
      curtain.querySelector('output').style.opacity = 1 - ease(reveal, 0, 0.32)
      curtain.style.opacity = 1 - ease(reveal, 0.24, 0.42)
      brand.style.opacity = 1 - ease(reveal, 0.42, 0.55)
      brand.style.width = frame.size + 'px'
      brand.style.top = frame.y * 100 + '%'
      if (reveal > 0.56) {
        brand.remove()
        curtain.remove()
      }
    }
    const ui = ease(reveal, 1.23, 2.08) * (1 - ease(exit, 0, 0.24))
    const fade = 1 - ease(h, 0, 0.54)
    landing.style.opacity = ui * fade
    top.style.opacity = ui * Math.max(fade, world)
    landing.inert = story || exit > 0.18
    backdrop.style.opacity = 1 - ease(exit, 0.43, 0.64)
    pool.style.opacity = ui * (1 - h)
    canvas.style.opacity = 1 - 0.35 * world * (1 - finish)
    narrative(at, exit)
    const showRing =
      (fine && pointerVisible) || (!story && h > 0 && pointer !== null)
    ring.style.opacity = showRing ? 1 : 0
    ring.classList.toggle(
      'dot',
      story || (!over && frame.near < 0.24 && h === 0),
    )
    ring.classList.toggle('over', !story && (over || h > 0))
    const attraction = over ? frame.near * 0.035 : 0
    const ringX = pointerVisible
      ? mix(px, frame.w / 2, attraction)
      : frame.w / 2
    const ringY = pointerVisible
      ? mix(py, frame.h * 0.45, attraction)
      : frame.h * 0.45
    ring.style.transform = 'translate(' + ringX + 'px,' + ringY + 'px)'
    stroke.style.strokeDashoffset = story ? 1 : 1 - h
  }
  return {
    measure,
    start,
    tick,
    get length() {
      return home
    },
  }
}
