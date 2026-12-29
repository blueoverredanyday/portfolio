// The source monogram is a single closed contour. Sample its quadratic joins
// directly so the crest and the stroke endings stay aligned with the loader.
function megaGeometry(path) {
  const tokens = path.getAttribute('d').match(/[A-Z]|-?[\d.]+/g)
  const points = []
  let x = 0,
    y = 0,
    i = 0
  const number = () => Number(tokens[i++])
  function add(a, b) {
    x = a
    y = b
    points.push([x - 115, 58 - y])
  }
  while (i < tokens.length) {
    const command = tokens[i++]
    if (command === 'M' || command === 'L') add(number(), number())
    else if (command === 'H') add(number(), y)
    else if (command === 'V') add(x, number())
    else if (command === 'Q') {
      const u = x,
        v = y,
        c = number(),
        d = number(),
        a = number(),
        b = number()
      for (let j = 1; j <= 12; j++) {
        const t = j / 12,
          s = 1 - t
        add(
          s * s * u + 2 * s * t * c + t * t * a,
          s * s * v + 2 * s * t * d + t * t * b,
        )
      }
    }
  }
  const n = points.length
  const normals = points.map(([x, y], i) => {
    function normal(p, sign) {
      const a = (p[1] - y) * sign,
        b = (x - p[0]) * sign
      const length = Math.hypot(a, b)
      return [a / length, b / length]
    }
    const a = normal(points[(i + n - 1) % n], 1)
    const b = normal(points[(i + 1) % n], -1)
    const length = Math.hypot(a[0] + b[0], a[1] + b[1])
    return [(a[0] + b[0]) / length, (a[1] + b[1]) / length]
  })
  const data = []
  const radius = 2.1
  function ring(angle, sign) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    return points.map(([x, y], i) => {
      const [a, b] = normals[i]
      return [
        x - radius * (1 - c) * a,
        y - radius * (1 - c) * b,
        sign * (12 + radius * s),
        a * c,
        b * c,
        sign * s,
      ]
    })
  }
  // Split long edges in the cap and sides to carry deformation through the face.
  function triangle(a, b, c) {
    const length = (u, v) =>
      (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2
    const ab = length(a, b),
      bc = length(b, c),
      ca = length(c, a)
    if (Math.max(ab, bc, ca) < 100) {
      data.push(...a, ...b, ...c)
      return
    }
    if (bc >= ab && bc >= ca) [a, b, c] = [b, c, a]
    else if (ca >= ab) [a, b, c] = [c, a, b]
    const mid = a.map((v, k) => (v + b[k]) / 2)
    triangle(a, mid, c)
    triangle(mid, b, c)
  }
  function connect(a, b) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      triangle(a[i], a[j], b[i])
      triangle(b[i], a[j], b[j])
    }
  }
  function cap(contour) {
    const cross = (a, b, c) =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    const poly = contour.slice()
    while (poly.length > 2) {
      const count = poly.length
      let best = -1,
        score = Infinity
      for (let i = 0; i < count; i++) {
        const a = poly[(i + count - 1) % count],
          b = poly[i],
          c = poly[(i + 1) % count]
        if (cross(a, b, c) >= 0) continue
        const cost = (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2
        if (cost >= score) continue
        if (
          poly.some(
            (p) =>
              p !== a &&
              p !== b &&
              p !== c &&
              cross(a, b, p) <= 0 &&
              cross(b, c, p) <= 0 &&
              cross(c, a, p) <= 0,
          )
        )
          continue
        best = i
        score = cost
      }
      if (best < 0) throw Error('Invalid monogram contour')
      triangle(
        poly[(best + count - 1) % count],
        poly[best],
        poly[(best + 1) % count],
      )
      poly.splice(best, 1)
    }
  }
  connect(ring(0, 1), ring(0, -1))
  for (const side of [1, -1]) {
    let last = ring(0, side)
    for (let k = 1; k <= 9; k++) {
      const next = ring((Math.PI * k) / 18, side)
      connect(last, next)
      last = next
    }
    cap(last)
  }
  return new Float32Array(data)
}
