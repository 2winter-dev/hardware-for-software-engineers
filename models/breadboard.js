// Local axes: numbers run along x, a–j along z. Y=0 is the plastic face.
export function breadboard(THREE, root, state) {
  const T = THREE, V = T.Vector3
  const {open, wired, probe} = state
  const W = 16.2, D = 13.4, pitch = 0.72
  const x = col => col - 7.5
  const z = row => row < 5 ? -1 - (4 - row) * pitch : 1 + (row - 5) * pitch
  const holes = ['a4 e4', 'a4 a5', 'e4 f4', 'f4 j4'][probe] || 'a4 e4'
  const blue = '#007ab6', orange = '#df6614', red = '#c43931', ink = '#223c4b'
  const colors = new Map()
  const key = (col, row) => col + (row < 5 ? 'a' : 'f')
  const pair = holes.split(' ').map(id => [Number(id.slice(1)), id.charCodeAt(0) - 97, id])
  if (wired) {
    colors.set('4a', red)
    colors.set('8a', '#007f72')
    colors.set('10a', ink)
  } else {
    pair.forEach(([col, row]) => {
      const k = key(col, row)
      if (!colors.has(k)) colors.set(k, colors.size ? orange : blue)
    })
  }

  // Batch the repeated folded contacts, including the two sides of each jaw.
  const parts = []
  const tmp = new T.Object3D()
  function block(px, py, pz, w, h, d, color, angle = 0, axis = 'z') {
    tmp.position.set(px, py, pz)
    tmp.rotation.set(0, 0, 0)
    tmp.rotation[axis] = angle
    tmp.scale.set(w, h, d)
    tmp.updateMatrix()
    parts.push([tmp.matrix.clone(), new T.Color(color)])
  }
  function mesh(geo, color, px, py, pz, props = {}) {
    const material = new T.MeshStandardMaterial({color, roughness: .54, ...props})
    const item = new T.Mesh(geo, material)
    item.position.set(px, py, pz)
    root.add(item)
    return item
  }
  function slab(px, py, pz, w, d, height, color) {
    const r = .14, a = w / 2, b = d / 2
    const outline = new T.Shape()
    outline.moveTo(-a + r, -b)
    outline.lineTo(a - r, -b)
    outline.quadraticCurveTo(a, -b, a, -b + r)
    outline.lineTo(a, b - r)
    outline.quadraticCurveTo(a, b, a - r, b)
    outline.lineTo(-a + r, b)
    outline.quadraticCurveTo(-a, b, -a, b - r)
    outline.lineTo(-a, -b + r)
    outline.quadraticCurveTo(-a, -b, -a + r, -b)
    const geo = new T.ExtrudeGeometry(outline, {depth: height - .08, bevelSegments: 2, bevelSize: .038, bevelThickness: .04})
    geo.rotateX(-Math.PI / 2)
    mesh(geo, color, px, py + .04, pz)
  }
  const floor = -.64
  slab(0, -.94, 0, W, D, .29, '#718895')
  if (!open) {
    for (const side of [-1, 1]) {
      slab(0, floor, side * 2.65, W - .03, 4.24, .63, '#e8e8dc')
      slab(0, floor, side * 5.79, W - .03, 1.74, .63, '#e3e3d8')
    }
  }
  // All of the silkscreen is drawn in one pass. The open view keeps the same
  // coordinates on the backplate, so removing the shell never moves a node.
  function canvas(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d')
  }
  const ctx = canvas(1944, 1608)
  ctx.scale(120, 120)
  ctx.translate(W / 2, D / 2)
  function rect(cx, cz, w, d, color, r = .04) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(cx - w / 2, cz - d / 2, w, d, r)
    ctx.fill()
  }
  function text(content, cx, cz, size, color = ink) {
    ctx.fillStyle = color
    ctx.font = 'bold ' + size * 100 + 'px monospace'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.save()
    ctx.translate(cx, cz)
    ctx.scale(.01, .01)
    ctx.fillText(content, 0, 0)
    ctx.restore()
  }
  function socket(cx, cz, color, rail = false) {
    if (open) {
      // Two spring fingers, sloping towards the inserted pin.
      for (const s of [-1, 1]) {
        const a = rail ? 0 : s * .153, b = rail ? s * .153 : 0
        block(cx + a, -.388, cz + b, rail ? .38 : .068, .34, rail ? .068 : .38, color, s * (rail ? -.46 : .46), rail ? 'x' : 'z')
        block(cx + a * .76, -.186, cz + b * .76, rail ? .38 : .066, .12, rail ? .066 : .38, color, s * (rail ? .63 : -.63), rail ? 'x' : 'z')
      }
      return
    }
    // The recess has a dark well, lit lip and an inset pin below its rim.
    rect(cx, cz, .432, .432, '#fffef6', .08)
    rect(cx, cz - .018, .405, .4, color || '#a5afac', .06)
    rect(cx, cz - .03, .275, .258, '#31424a')
    rect(cx, cz + .026, .19, .047, '#977853', .012)
  }
  for (const side of [-1, 1]) {
    const center = side * 2.65
    rect(0, center, W - .05, 4.24, open ? '#dae2e3' : '#f6f5ea', .14)
    rect(0, side * 5.79, W - .05, 1.74, open ? '#dae2e3' : '#f6f5ea', .14)
    for (let i = 1; i <= 14; i++) {
      const cx = x(i)
      const active = colors.get(key(i, side < 0 ? 0 : 5))
      if (active) {
        rect(cx, center - side * .21, .65, 3.5, active + '3d', .15)
        rect(cx, center - side * .21, .056, 2.9, active)
      }
      if (open) {
        rect(cx + .048, center - side * .21 + .05, .58, 3.51, '#263a4836', .08)
        block(cx, -.582, center - side * .21, .52, .104, 3.44, active || '#cb9d56')
      }
      text(i, cx, side * 4.47, .39, active || '#384e5b')
    }
    for (const polarity of [-1, 1]) {
      const rz = side * (5.75 + polarity * .34)
      const tint = polarity > 0 ? red : blue
      const metal = wired && side < 0 ? (polarity > 0 ? red : ink) : '#bb904f'
      rect(0, rz + side * polarity * .324, 14.55, .064, tint)
      for (const end of [-1,1]) text(polarity > 0 ? '+' : '−', end * 7.61, rz, .51, tint)
      if (open) block(0, -.582, rz, 13.57, .104, .51, metal)
      for (let i = 1; i <= 14; i++) socket(x(i), rz, open ? metal : undefined, true)
    }
  }
  for (let j = 0; j < 10; j++) {
    for (const end of [-1, 1]) text('abcdefghij'[j], end * 7.58, z(j), .436)
    for (let i = 1; i <= 14; i++) socket(x(i), z(j), colors.get(key(i, j)) || (open ? '#cb9d56' : null))
  }
  const map = new T.CanvasTexture(ctx.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const face = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshBasicMaterial({map, alphaTest: .4}))
  face.position.y = open ? floor : .002
  face.rotation.x = -Math.PI / 2
  root.add(face)

  function tag(str, cx, cy, cz, tint, w = .92) {
    const c = canvas(Math.ceil(144 * w), 104)
    const cw = c.canvas.width
    c.beginPath()
    c.roundRect(3, 3, cw - 6, 98, 24)
    c.fillStyle = tint
    c.fill()
    c.lineWidth = 5
    c.strokeStyle = '#fffdf6'
    c.stroke()
    c.fillStyle = '#fff'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 60px sans-serif'
    c.fillText(str, cw / 2, 54)
    const t = new T.CanvasTexture(c.canvas)
    t.colorSpace = T.SRGBColorSpace
    const marker = new T.Sprite(new T.SpriteMaterial({map: t, depthTest: false, depthWrite: false, transparent: true}))
    marker.scale.set(w, .723, 1)
    marker.position.set(cx, cy, cz)
    marker.renderOrder = 4
    root.add(marker)
  }
  function rod(a, b, radius, color) {
    const u = new V(...a), v = new V(...b)
    const tube = mesh(new T.CylinderGeometry(radius, radius, u.distanceTo(v), 16), color, 0, 0, 0, {metalness: .18})
    tube.position.lerpVectors(u, v, .5)
    tube.quaternion.setFromUnitVectors(new V(0, 1, 0), v.sub(u).normalize())
  }
  function cable(points, radius, color) {
    const curve = new T.CatmullRomCurve3(points.map(p => new V(...p)))
    mesh(new T.TubeGeometry(curve, 32, radius, 10, false), color, 0, 0, 0, {roughness: .32})
  }
  const bottom = open ? -.5 : .016
  if (!wired) {
    for (const [col, row, id] of pair) {
      const cx = x(col), cz = z(row), tint = colors.get(key(col, row))
      rod([cx, bottom, cz], [cx, .85, cz], .058, tint)
      const ring = mesh(new T.TorusGeometry(.283, .074, 10, 32), tint, cx, .06, cz)
      ring.rotation.x = -Math.PI / 2
      tag(id, cx, 1.05, cz, tint, .873)
    }
  } else {
    // Bench supply enters at the far left. The two wires terminate on the
    // upper rails only. Neither of the opposite rails is connected.
    const pos = -6.09, neg = -5.41
    for (const [label, cx, rz, color, vz] of [
      ['3.3 V', x(1), pos, red, -6.2], ['GND', x(2), neg, ink, -4.72]
    ]) {
      cable([[cx, bottom, rz],[cx,.57,rz],[cx-.28,.8,rz],[-8.9,.8,vz]], .081, color)
      tag(label, -9.05, .84, vz, color, 1.65)
    }
    for (const [a, b, rz, color] of [[x(3),x(4),pos,red],[x(10),x(10),neg,ink]]) {
      cable([[a,bottom,rz],[a,.56,rz],[a,.89,rz+.31],[b,.89,z(0)-.31],[b,.56,z(0)],[b,bottom,z(0)]], .082, color)
    }
    // 220 Ω ±5%, with the tolerance band spaced apart.
    const center = (x(4) + x(8)) / 2, h = .81, row = z(2)
    for (const s of [-1,1]) {
      const a = center + s * 2
      cable([[a,bottom,row],[a,h-.16,row],[a-s*.13,h,row],[center+s*.96,h,row]], .049, '#97a5a3')
    }
    const profile = [[0,-1.26],[.22,-1.22],[.3,-1.12],[.3,-.88],[.255,-.74],[.255,.74],[.3,.88],[.3,1.12],[.22,1.22],[0,1.26]]
    const body = mesh(new T.LatheGeometry(profile.map(v => new T.Vector2(...v)),24), '#e5c387',center,h,row)
    body.rotation.z = -Math.PI / 2
    for (const [offset, color] of [[-.95,'#cb241b'],[-.51,'#cb241b'],[-.1,'#69301b'],[.95,'#c29122']]) {
      const r = Math.abs(offset) > .8 ? .308 : .265
      mesh(new T.CylinderGeometry(r,r,.159,24),color,center+offset,h,row).rotation.z = -Math.PI / 2
    }
    tag('220 Ω', center, 1.26, row - .79, ink, 1.74)
    const lx = x(9), lz = z(4)
    for (const s of [-1,1]) {
      const a = lx + s
      cable([[a,bottom,lz],[a,.29,lz],[lx+s*.24,.81,lz],[lx+s*.24,1.2,lz]], .054, '#949c9c')
      tag(s < 0 ? '+' : '−', a, .03, lz+.62, s < 0 ? red : ink, .66)
    }
    mesh(new T.CylinderGeometry(.66,.66,.15,36), '#c62621', lx,1.12,lz)
    const lensProfile = [[0,1.16],[.56,1.16],[.56,1.89],[.54,2.06],[.48,2.2],[.36,2.34],[.2,2.43],[0,2.47]]
    mesh(new T.LatheGeometry(lensProfile.map(v => new T.Vector2(...v)),36), '#f63123',lx,0,lz,
      {roughness: .15, emissive: '#b80b03', emissiveIntensity: .7})
    mesh(new T.SphereGeometry(.116,16,10), '#ffcda7',lx-.19,2.31,lz+.25,{emissive:'#ffbda0'})
    tag('LED',lx+2.17,2.18,lz-.32,red,1.33)
  }
  if (parts.length) {
    const clips = new T.InstancedMesh(new T.BoxGeometry(1,1,1),
      new T.MeshStandardMaterial({metalness:.29, roughness:.39}), parts.length)
    parts.forEach(([matrix, color], i) => {
      clips.setMatrixAt(i,matrix)
      clips.setColorAt(i,color)
    })
    root.add(clips)
  }
}
