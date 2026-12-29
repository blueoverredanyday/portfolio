// A shared surface in screen space. Each preview occupies one interval of the strip.
function createRibbon(canvas, images) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true })
  if (!gl) return flatRibbon(canvas, images)
  const program = gl.createProgram()
  function compile(type, source) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  compile(
    gl.VERTEX_SHADER,
    `
    attribute vec2 point;
    varying vec2 uv;
    varying float shade;
    uniform vec2 size;
    uniform float offset, speed, hover;
    void main(){
      uv=point;
      float x=point.x-.5+offset*1.065;
      float y=.5-point.y;
      float edge=smoothstep(.29,1.28,abs(x));
      float z=edge*(.33+.09*speed*sign(x));
      float wave=sign(x)*edge*(.36+.09*speed);
      float ripple=sin(point.x*3.14159)*sin(point.y*3.14159);
      z-=hover*ripple*.035;
      y+=wave+speed*.055*sin(3.*x)+hover*ripple*.012;
      shade=1.-edge*.17;
      gl_Position=vec4(vec2(x,y)*size*2.,0.,1.+z);
    }`,
  )
  compile(
    gl.FRAGMENT_SHADER,
    `
    precision mediump float;
    varying vec2 uv;
    varying float shade;
    uniform sampler2D art;
    void main(){gl_FragColor=vec4(texture2D(art,uv).rgb*shade,1.);}
  `,
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const points = []
  for (let i = 0; i < 96; i++) {
    for (let j = 0; j < 12; j++) {
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 0],
        [1, 1],
        [0, 1],
      ])
        points.push((i + x) / 96, (j + y) / 12)
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW)
  const attr = gl.getAttribLocation(program, 'point')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
  const maps = images.map((image) => {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE)
    return texture
  })
  const uniform = (name) => gl.getUniformLocation(program, name)
  const size = uniform('size'),
    offset = uniform('offset'),
    speed = uniform('speed'),
    hover = uniform('hover')
  return (position, width, velocity, over) => {
    const ratio = Math.min(devicePixelRatio, 1.6)
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (
      canvas.width !== Math.round(w * ratio) ||
      canvas.height !== Math.round(h * ratio)
    ) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(size, width / w, (width * 880) / 1500 / h)
    gl.uniform1f(speed, velocity)
    for (let i = -2; i <= 4; i++) {
      if (Math.abs(i - position) > 2) continue
      gl.uniform1f(offset, i - position)
      gl.uniform1f(hover, Math.abs(i - position) < 0.5 ? over : 0)
      gl.bindTexture(gl.TEXTURE_2D, maps[(i + 3) % 3])
      gl.drawArrays(gl.TRIANGLES, 0, points.length / 2)
    }
  }
}
function flatRibbon(canvas, images) {
  const context = canvas.getContext('2d')
  return (position, width) => {
    canvas.width = canvas.clientWidth
    canvas.height = canvas.clientHeight
    const height = (width * 880) / 1500
    images.forEach((img, i) =>
      context.drawImage(
        img,
        (canvas.width - width) / 2 + (i - position) * width * 1.065,
        (canvas.height - height) / 2,
        width,
        height,
      ),
    )
  }
}
