function createWorkspace(reduced, navigate) {
  const root = document.querySelector('.desk')
  const get = (selector) => root.querySelector(selector)
  const tabs = [...root.querySelectorAll('.tools button')]
  const layers = get('.layers')
  layers.querySelectorAll('button').forEach(button => {
    button.onclick = () => {
      const visible = button.getAttribute('aria-pressed') !== 'true'
      button.setAttribute('aria-pressed', String(visible))
      get('.' + button.dataset.layer).hidden = !visible
    }
  })
  const lines = [...document.querySelectorAll('.statement p')]
  const canvas = get('canvas')
  const clamp = (x) => Math.max(0, Math.min(1, x))
  const code = [
    'import * as THREE from "three"',
    '',
    'const curve = new THREE.TorusKnotGeometry(',
    '  1, 0.32, 192, 32, 2, 3',
    ')',
    'const finish = new THREE.MeshStandardMaterial({',
    '  color: 0x627cff, roughness: 0.24',
    '})',
    'const knot = new THREE.Mesh(curve, finish)',
    'scene.add(knot)',
  ]
  const pre = get('pre')
  const rows = code.map((text) => {
    const row = document.createElement('div')
    row.innerHTML = text.replace(
      /("[^"]*"|0x\w+|\b\d+(?:\.\d+)?\b)|(import|from|new|const|as)\b|(THREE|Mesh\w*|TorusKnotGeometry|add)\b/g,
      (match, value, keyword) =>
        '<span class="' +
        (value ? 'value' : keyword ? 'keyword' : 'type') +
        '">' +
        match +
        '</span>',
    )
    pre.append(row)
    return row
  })
  const length = code.join('\n').length
  const command = 'npm run build'
  let renderModel
  function update(progress, entry = 1) {
    const phase = (a, b) => clamp((progress - a) / (b - a))
    const model = phase(0.285, 0.36)
    const print = phase(0.695, 0.78)
    const active = print > 0.5 ? 2 : model > 0.5 ? 1 : 0
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === active))
    if (!reduced)
      lines.forEach(
        (line, i) =>
          (line.style.transform =
            'translateY(' + 100 * (i - model - print) + '%)'),
      )
    const typed = Math.floor(length * (entry * 0.34 + 0.66 * phase(0, 0.215)))
    let left = typed
    rows.forEach((row, i) => {
      const visible = Math.min(code[i].length, Math.max(0, left))
      row.style.width = visible + 'ch'
      row.classList.toggle(
        'typing',
        left >= 0 && left <= code[i].length && progress < 0.23,
      )
      left -= code[i].length + 1
    })
    get('samp').textContent = command.slice(
      0,
      Math.ceil(command.length * phase(0.215, 0.26)),
    )
    get('.terminal p').style.opacity = phase(0.26, 0.275)
    get('.editor').style.clipPath = 'inset(0 ' + model * 100 + '% 0 0)'
    get('.model-ui').style.opacity = 1 - print
    get('.poster').style.clipPath = 'inset(' + 100 * (1 - print) + '% 0 0)'
    canvas.style.opacity = 1 - print
    const sweep = phase(.775,.905)
    get('.grade').style.clipPath = 'inset(0 ' + 100*(1-sweep) + '% 0 0)'
    get('.divider').style.left = 100*sweep + '%'
    get('.divider').style.opacity = sweep > 0 && sweep < 1 ? 1 : 0
    get('.cover-type').style.clipPath = 'inset(0 ' + 100*(1-phase(.89,.965)) + '% 0 0)'
    layers.style.opacity = phase(.91,.97)
    layers.inert = progress < .94
    get('.status span').textContent = [
      'JavaScript   /   scene.js',
      'Object mode   /   knot.blend',
      'RGB   /   stillness.psd',
    ][active]
    get('.status span:last-child').textContent = [
      'Ln ' + Math.min(10, code.join('\n').slice(0, typed).split('\n').length),
      Math.round(6144 * phase(0.305, 0.53)) + ' faces',
      '3 layers',
    ][active]
    if (model > 0) {
      renderModel ??= knotRenderer(canvas)
      renderModel(
        phase(0.305, 0.53),
        phase(0.5, 0.66),
        phase(0.31, 0.78),
        print,
      )
    }
  }
  tabs.forEach(
    (tab, i) =>
      (tab.onclick = () => {
        const destination = [0.272, 0.67, 0.98][i]
        if (reduced) update(destination)
        else navigate(destination)
      }),
  )
  if (reduced) update(0.272)
  return update
}

function knotRenderer(canvas) {
  const geometry = new THREE.TorusKnotGeometry(1, 0.32, 192, 32, 2, 3)
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 30)
  camera.position.z = 6.3
  const scene = new THREE.Scene()
  const wire = new THREE.MeshBasicMaterial({
    color: 0xff9957,
    wireframe: true,
    transparent: true,
  })
  const finish = new THREE.MeshStandardMaterial({
    color: 0x627cff,
    roughness: 0.24,
    metalness: 0.42,
  })
  const knot = new THREE.Mesh(geometry, finish)
  const grid = new THREE.Mesh(geometry, wire)
  grid.scale.setScalar(1.003)
  knot.add(grid)
  scene.add(knot, new THREE.HemisphereLight(0xffffff, 0x242650, 1.35))
  for (const [x, y, z, power] of [
    [-3, 5, 4, 4],
    [3, -1, -2, 6],
    [4, 1, 2, 1.8],
  ]) {
    const lamp = new THREE.DirectionalLight(0xffffff, power)
    lamp.position.set(x, y, z)
    scene.add(lamp)
  }
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  const renderer = context
    ? new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    : null
  renderer?.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  const pen = renderer ? null : canvas.getContext('2d')
  let width, height
  return (build, shade, angle, print) => {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (renderer) renderer.setSize(width, height, false)
      else {
        canvas.width = width
        canvas.height = height
      }
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    geometry.setDrawRange(0, Math.floor(192 * build) * 32 * 6)
    wire.opacity = (1 - shade) * 0.66
    grid.visible = shade < 1
    finish.color.setRGB(
      0.028 + 0.094 * shade,
      0.035 + 0.166 * shade,
      0.055 + 0.945 * shade,
    )
    knot.rotation.set(0.4 + angle * 1.5, angle * 3.8, 0.25 + angle * 1.4)
    knot.scale.setScalar(Math.min(1, camera.aspect) * (1 - 0.54 * print))
    knot.position.set(-0.77 * print, -0.64 * print, 0)
    if (renderer) return renderer.render(scene, camera)
    // Project the same geometry into a 2D wireframe on devices without WebGL.
    camera.updateMatrixWorld()
    knot.updateMatrixWorld()
    pen.clearRect(0, 0, width, height)
    pen.strokeStyle = shade > 0.5 ? '#728aff' : '#ffa26a'
    const vertex = new THREE.Vector3()
    pen.beginPath()
    for (let i = 0; i < 192 * build; i += 2) {
      for (let j = 0; j <= 32; j++) {
        vertex
          .fromBufferAttribute(geometry.attributes.position, i * 33 + j)
          .applyMatrix4(knot.matrixWorld)
          .project(camera)
        pen[j ? 'lineTo' : 'moveTo'](
          ((vertex.x + 1) * width) / 2,
          ((1 - vertex.y) * height) / 2,
        )
      }
    }
    pen.stroke()
  }
}
