function createMetal(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
  })
  if (!gl) return null
  const mesh = megaGeometry(document.getElementById('monogram'))
  // A softly rounded height field follows the actual outlines, including the
  // inside corners. Its gradient bends the reflections around each stroke.
  const relief = document.createElement('canvas')
  relief.width = 1040
  relief.height = 584
  const ctx = relief.getContext('2d')
  ctx.translate(60, 60)
  ctx.scale(4, 4)
  const outline = new Path2D(
    document.getElementById('monogram').getAttribute('d'),
  )
  ctx.fillStyle = 'white'
  ctx.filter = 'blur(34px)'
  ctx.fill(outline)
  // Filter before differentiation so small changes in alpha cannot make
  // sharp specular streaks jump across the curved face.
  const { width: cols, height: rows } = relief
  const pixels = ctx.getImageData(0, 0, cols, rows).data
  const field = new Float32Array(cols * rows)
  const scratch = new Float32Array(field.length)
  for (let i = 0; i < field.length; i++) field[i] = pixels[4 * i + 3] / 255
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < rows; y++) {
      let sum = 0
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x
        sum += field[i] - (x >= 13 ? field[i - 13] : 0)
        if (x >= 6) scratch[i - 6] = sum / 13
      }
    }
    for (let x = 0; x < cols; x++) {
      let sum = 0
      for (let y = 0; y < rows; y++) {
        const i = y * cols + x
        sum += scratch[i] - (y >= 13 ? scratch[i - 13 * cols] : 0)
        if (y >= 6) field[i - 6 * cols] = sum / 13
      }
    }
  }
  const slopes = new Float32Array(field.length * 2)
  for (let i = 4 * cols; i < field.length - 4 * cols; i++) {
    slopes[2 * i] = field[i - 4] - field[i + 4]
    slopes[2 * i + 1] = field[i + 4 * cols] - field[i - 4 * cols]
  }
  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    uniform vec4 frame; // width, height, screen size, vertical centre
    uniform vec4 pose; // pitch, yaw, depth, time
    uniform vec4 state; // pressure, chrome, flatten, vision
    uniform float shift;
    out vec3 N,P,local;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      float t=pose.w, h=state.x, depth=pose.z;
      vec3 p=position;
      vec2 q=p.xy/115.;
      float a=3.6*q.x-4.2*q.y+t*.18;
      float b=q.x*8.+q.y*5.-t*.28;
      float liquid=.7+h*h*7.+state.w*.65;
      float wave=sin(a+h*5.)+.37*sin(b-h*6.);
      p.z+=normal.z*(2.8-1.8*dot(q,q));
      p.z+=liquid*wave;
      p.z*=depth;
      p.y*=1.-.11*sin(h*3.14159);
      float tension=smoothstep(.12,.72,h)*(1.-smoothstep(.74,1.,h));
      p.xy+=tension*vec2(5.*sin(b+6.*h),9.*cos(a-8.*h));
      p.xy=rot(.17*tension*sin(3.*length(q)+6.*h))*p.xy;
      vec3 n=normal;
      n.xy+=abs(n.z)*depth*(.13*q+vec2(.052*sin(a),.045*cos(b*.6))-
        liquid*(vec2(3.6,-4.2)*cos(a+h*5.)+.37*vec2(8.,5.)*cos(b-h*6.))/115.);
      local=p;
      mat2 pitch=rot(pose.x),yaw=rot(pose.y);
      p.yz=pitch*p.yz;n.yz=pitch*n.yz;
      p.xz=yaw*p.xz;n.xz=yaw*n.xz;
      P=p;N=n;
      float w=1.-p.z/455.;
      vec2 center=vec2(shift,1.-2.*frame.w);
      gl_Position=vec4(p.xy*frame.z/115./frame.xy+center*w,-p.z/180.,w);
    }`
  const fragment = `#version 300 es
    precision highp float;
    in vec3 N,P,local;
    out vec4 outputColor;
    uniform vec4 state,pose;
    uniform vec3 focus;
    uniform sampler2D relief;
    vec2 bevel(vec2 point){
      vec2 uv=(vec2(point.x,-point.y)+vec2(130.,73.))/vec2(260.,146.);
      return texture(relief,uv).rg;
    }
    float panel(float v,float width,float blur){
      return 1.-smoothstep(width,width+blur,abs(v));
    }
    void main(){
      float h=state.x, chrome=state.y, t=pose.w;
      vec3 view=normalize(vec3(0.,0.,455.)-P);
      vec3 n=normalize(N);
      vec2 uv=local.xy/115.;
      float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.545);
      float d=length(uv-focus.xy);
      vec2 flow=uv*3.6;
      flow+=.52*vec2(sin(flow.y+t*.48),cos(flow.x-t*.39));
      n.xy+=abs(n.z)*(bevel(local.xy)*3.5+
        .088*vec2(cos(flow.x+flow.y+t*.55),sin(flow.x-flow.y-t*.48)));
      vec2 pull=uv-vec2(.04,-.2);
      n.xy+=normalize(pull+.0001)*sin(length(pull)*15.-h*17.)*.34*h;
      float ripple=sin(19.*d-t*1.35+7.*h);
      n.xy+=vec2(.012,.018)*ripple*(state.w+2.*h*h)*exp(-d);
      vec3 r=reflect(-view,normalize(n));
      vec3 transmission=refract(-view,normalize(n),.71);
      r.xy+=transmission.xy*.21*h*h;
      float fres=pow(1.-abs(dot(view,normalize(n))),3.);
      float drift=.078*sin(t*.31)+.032*sin(t*.57);
      vec2 s=r.xy+uv*vec2(.17,.23);
      float horizon=s.y-.48*s.x+drift+.07*sin(5.*s.x+t*.34);
      float rough=.024+.008*sin(uv.x*8.)+.003*grain-.006*h;
      float light=.062+.22*max(0.,r.y)+.08*max(0.,-r.x);
      light+=panel(horizon-.24,.018,rough+.19)*.6;
      light+=panel(horizon-.205,.022,rough)*.51;
      light+=panel(horizon+.29,.026,.09)*.64;
      light+=panel(horizon+.365,.005,rough)*.67;
      light+=panel(s.x+.48*s.y+.59+drift,.065,.18)*.82;
      light+=panel(s.x-.8+.18*s.y,.04,rough)*1.1;
      light+=panel(s.y+.48-.15*s.x+drift,.012,.075)*.58;
      light+=panel(s.x+.26*s.y-.48+drift,.01,.17)*.21;
      light+=panel(r.z+.28,.12,.34)*.86;
      light+=panel(r.y-.82,.05,.14)*.68;
      light+=focus.z*.35*exp(-d*4.);
      light*=1.-.22*h;
      light+=fres*.72;
      light+=panel(horizon+.07,.006,.024)*.74;
      light+=panel(s.x+s.y*.24-.15,.016,.075)*.36;
      light+=.14*pow(.5+.5*sin(horizon*12.),3.);
      float sweep=1.-smoothstep(.0,.2,abs(uv.x-.3*uv.y-mix(-1.45,1.45,chrome)));
      float flash=panel(uv.x+.45*uv.y+1.4-2.8*smoothstep(.81,1.,h),.05,.28)*smoothstep(.76,.86,h);
      vec3 color=vec3(.92,.958,1.)*light+.22*light*light+flash;
      color=color/(.88+color*.34);
      color+=.009*(grain-.5);
      color=mix(vec3(1.),color,chrome)+sweep*.55;
      color=mix(color,vec3(.065,.065,.08),state.z);
      outputColor=vec4(color,1.);
    }`
  // Draw the inside wall as continuous rings along a moving camera axis.
  // The near lip passes behind the eye and the far lip opens onto the story.
  const tunnelVertex = `#version 300 es
    precision highp float;
    uniform vec3 path;
    out vec3 point, wallNormal;
    out float along;
    vec3 wall(float a,float z){
      float turn=a+z*.88;
      float radius=1.+.17*sin(turn*3.+z*.67)+.11*cos(2.*a-z*1.8)+.052*sin(5.*turn);
      radius+=.42*exp(-z*4.)+.6*exp((z-10.)*3.);
      vec2 bend=.22*vec2(sin(1.36*z),sin(.86*z));
      return vec3(radius*vec2(cos(a),sin(a))+bend,z);
    }
    void main(){
      int cell=gl_VertexID/6;
      int k=gl_VertexID%6;
      int x=cell%128+int(k==1||k==4||k==5);
      int y=cell/128+int(k==2||k==3||k==5);
      along=float(y)/144.;
      float a=6.2831853*float(x)/128.;
      float z=10.*along;
      point=wall(a,z);
      vec3 tangent=wall(a+.002,z)-wall(a-.002,z);
      vec3 forward=wall(a,z+.002)-wall(a,z-.002);
      wallNormal=normalize(cross(tangent,forward));
      float u=path.z;
      float eye=mix(-7.,11.,u);
      float distance=z-eye;
      vec2 center=.22*vec2(sin(1.36*max(eye,0.)),sin(.86*max(eye,0.)));
      float roll=u*1.85;
      mat2 rotation=mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
      vec2 xy=rotation*(point.xy-center);
      float focal=mix(.01,1.6,smoothstep(0.,.27,u));
      vec2 screen=xy*focal*min(path.x,path.y)/path.xy;
      screen+=vec2(.04,-.19)*(1.-smoothstep(.0,.35,u))*distance;
      gl_Position=vec4(screen,distance*.995-.06,distance);
    }`
  const tunnelFragment = `#version 300 es
    precision highp float;
    uniform vec3 path;
    in vec3 point, wallNormal;
    in float along;
    out vec4 outColor;
    void main(){
      float u=path.z;
      float eye=mix(-7.,11.,u);
      vec2 center=.22*vec2(sin(1.36*max(eye,0.)),sin(.86*max(eye,0.)));
      vec3 ray=normalize(point-vec3(center,eye));
      vec3 n=normalize(wallNormal);
      vec3 r=reflect(ray,n);
      float v=.64*r.x+.32*r.y+.44*r.z+.21*sin(4.*r.y+point.z-u*7.);
      float band=.5+.5*sin(6.5*v+2.*sin(r.y*3.+u*5.));
      float l=.038+.46*band*band+pow(band,19.)*.78;
      l+=.75*exp(-abs(v-.17)*20.)+.2*max(0.,r.y);
      l*=.38+.62*smoothstep(0.,.55,1.-along);
      vec3 silver=vec3(.88,.937,1.)*l;
      float lip=smoothstep(0.,.012,along);
      float farEnd=smoothstep(.80,1.,along);
      float alpha=smoothstep(.0,.13,u)*lip*(1.-farEnd*smoothstep(.36,.78,u));
      outColor=vec4(silver,alpha);
    }`
  let passage, pathLocation
  let program,
    uniforms,
    quality = 1,
    slow = 0,
    last = 0
  function link(vertex, fragment) {
    const program = gl.createProgram()
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program))
    return program
  }
  function setup() {
    passage = link(tunnelVertex, tunnelFragment)
    pathLocation = gl.getUniformLocation(passage, 'path')
    program = link(vertex, fragment)
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW)
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12)
    }
    uniforms = Object.fromEntries(
      ['frame', 'pose', 'state', 'shift', 'focus'].map((name) => [
        name,
        gl.getUniformLocation(program, name),
      ]),
    )
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RG16F,
      cols,
      rows,
      0,
      gl.RG,
      gl.FLOAT,
      slopes,
    )
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.enable(gl.DEPTH_TEST)
  }
  setup()
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', setup)
  return function draw(v) {
    if (gl.isContextLost()) return false
    const now = performance.now()
    if (now - last > 32 && now - last < 130) slow++
    else slow = Math.max(0, slow - 1)
    if (slow > 15) {
      quality = Math.max(0.65, quality - 0.15)
      slow = 0
    }
    last = now
    const ratio = Math.min(devicePixelRatio, 1.75, 2000 / v.w) * quality
    const width = Math.round(v.w * ratio),
      height = Math.round(v.h * ratio)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.useProgram(program)
    gl.uniform4f(uniforms.frame, v.w, v.h, v.size, v.y)
    gl.uniform4f(uniforms.pose, v.pitch, v.yaw, v.depth, v.time)
    gl.uniform4f(uniforms.state, v.hold, v.chrome, v.flat, v.inside)
    gl.uniform3f(uniforms.focus, v.mx, v.my, v.near)
    gl.uniform1f(uniforms.shift, v.shift)
    gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 6)
    if (v.dive > 0.55 && v.dive < 1.48) {
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(
        gl.SRC_ALPHA,
        gl.ONE_MINUS_SRC_ALPHA,
        gl.ONE,
        gl.ONE_MINUS_SRC_ALPHA,
      )
      gl.useProgram(passage)
      gl.uniform3f(pathLocation, v.w, v.h, (v.dive - 0.55) / 0.93)
      gl.drawArrays(gl.TRIANGLES, 0, 128 * 144 * 6)
      gl.disable(gl.BLEND)
    }
    return true
  }
}
