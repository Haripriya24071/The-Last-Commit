import * as T from 'three'
import { prop } from './models'

const pi = Math.PI
function texture(file) {
  const t = new T.TextureLoader().load('/manor/' + file)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function grounds(
  outdoor,
  { box, tube, orb, shape, glow, bake, paint, slate, earth, path, grain, flaking }
) {
  let seed = 1893
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const stone = texture('ashlar.webp'),
    ivy = texture('ivy.webp'),
    oak = texture('oak.webp')
  stone.wrapS = stone.wrapT = T.RepeatWrapping
  const windows = [0, 1, 2, 3].map((i) => {
    const t = texture('mullions.webp')
    t.repeat.set(0.24, 0.99)
    t.offset.set(0.005 + 0.25 * i, 0.005)
    return t
  })
  const sky = new T.Mesh(
    new T.SphereGeometry(86, 52, 36),
    new T.MeshBasicMaterial({
      map: texture('cloud_layers.jpg'),
      side: T.BackSide,
      fog: false,
      color: 0xbfc6cb
    })
  )
  sky.scale.x = -1
  sky.position.set(0, 0, 14)
  sky.rotation.y = 2.62
  const voidColor = 0x141412,
    iron = 0x211e1b,
    lead = 0x655f55,
    trim = 0xbdb6a6,
    grey = 0xb7b4a7
  // Keep the ashlar courses the same scale on the walls, buttresses and chimneys.
  function ash(x, y, z, w, h, d, c = grey) {
    const m = box(x, y, z, w, h, d, c, stone),
      uv = m.geometry.attributes.uv
    const offset = random()
    for (let i = 0; i < uv.count; i++) {
      const face = i >> 2
      const sx = face < 2 ? d : w,
        sy = face === 2 || face === 3 ? d : h
      uv.setXY(i, offset + (uv.getX(i) * sx) / 4.6, (y + (uv.getY(i) - 0.5) * sy) / 4.6)
    }
    return m
  }
  function plane(t, x, y, z, w, h, c, lit = false) {
    return shape(new T.PlaneGeometry(w, h), c, x, y, z, t, lit)
  }
  function plant(t, x, y, z, w, h, yaw = 0, flip = false, tint = 0x968975) {
    const o = plane(t, x, y + h / 2, z, w, h, tint)
    o.material.alphaTest = 0.31
    o.material.side = T.DoubleSide
    o.rotation.y = yaw
    if (flip)
      o.geometry.attributes.uv.array.forEach((u, i, uv) => {
        if (!(i % 2)) uv[i] = 1 - u
      })
    return o
  }
  function vine(x, y, z, w, h, reverse = false) {
    const o = plant(ivy, x, y, z, w, h, 0, random() > 0.5)
    o.rotation.z = (random() - 0.5) * 0.25 + (reverse ? pi : 0)
    return o
  }
  function bar(x1, y1, x2, y2, z, w, d, c = trim) {
    const m = ash((x1 + x2) / 2, (y1 + y2) / 2, z, Math.hypot(y1 - y2, x1 - x2) + 0.03, w, d, c)
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1)
  }
  const candlePanes = []
  function casement(x, y, z, count = 2, h = 2.72, special = false) {
    const unit = h * 0.395,
      w = unit * count
    box(x, y, z + 0.025, w + 0.27, h + 0.26, 0.092, voidColor)
    for (let i = 0; i < count; i++) {
      let cx = x + (i - (count - 1) * 0.5) * unit
      const variant = special && i === 0 ? 1 : [0, 2, 3, 0, 0][Math.floor(random() * 5)]
      let m = plane(windows[variant], cx, y, z + 0.085, unit, h, 0xb1ac9f)
      if (special) {
        m.material = m.material.clone()
        m.material.emissiveMap = windows[variant]
        m.material.emissive.set(0xff9247)
        m.material.emissiveIntensity = 0.9
        candlePanes.push(m.material)
      }
      if (i) ash(cx - unit * 0.5, y, z + 0.126, 0.095, h, 0.14, 0x888273)
    }
    for (const k of [-1, 1]) {
      ash(x + k * (w / 2 + 0.09), y, z + 0.137, 0.18, h + 0.26, 0.24)
      ash(x + k * (w / 2 + 0.193), y, z + 0.09, 0.052, h + 0.42, 0.11, lead)
      ash(x, y + k * (h / 2 + 0.087), z + 0.13, w + 0.58, 0.16, 0.34)
      ash(x, y + k * (h / 2 + 0.199), z + 0.154, w + 0.69, 0.069, 0.45, trim)
    }
    for (let i of [-1, 1]) ash(x, y + (i * h) / 6, z + 0.126, w, 0.049, 0.065, 0x928875)
    if (!special && random() < 0.31)
      for (let n = 0; n < 2; n++) {
        const angle = (random() - 0.5) * 0.55
        box(
          x,
          y + (0.46 - n) * h * 0.32,
          z + 0.29,
          w + 0.35,
          0.175,
          0.086,
          0x624933,
          flaking
        ).rotation.z = angle
        for (const k of [-1, 1])
          orb(
            x + k * w * 0.45,
            y + (0.46 - n) * h * 0.32 + k * w * 0.45 * Math.sin(angle),
            z + 0.34,
            0.02,
            0.02,
            0.015,
            iron
          )
      }
  }
  function chimney(x, z, y) {
    ash(x, (y + 8) / 2, z, 1.04, y - 8, 1.06, 0x797366)
    for (let i of [-1, 1]) {
      ash(x + i * 0.26, y + 0.37, z, 0.45, 1.45, 0.86, 0x8b7766)
      for (let j = 0; j < 3; j++)
        ash(x + i * 0.26, y + 0.85 + 0.108 * j, z, 0.51 + j * 0.05, 0.097, 0.98 + j * 0.04, lead)
      tube(x + i * 0.26, y + 1.31, z, 0.153, 0.46, 0x564130, 0.18)
      tube(x + i * 0.26, y + 1.54, z, 0.178, 0.084, 0x493529)
    }
  }
  function finial(x, y, z, r) {
    tube(x, y + 0.18 * r, z, 0.114 * r, 0.42 * r, lead, 0.186 * r)
    orb(x, y + 0.48 * r, z, 0.143 * r, 0.18 * r, 0.143 * r, lead)
    tube(x, y + 0.91 * r, z, 0.01 * r, 0.77 * r, iron, 0.064 * r)
  }
  function gable(x, z, w, y, h) {
    const geo = new T.BufferGeometry()
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3)
    )
    geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0, w / 4.6, 0, w / 9.2, h / 4.6], 2))
    geo.setIndex([0, 1, 2])
    geo.computeVertexNormals()
    shape(geo, grey, x, y, z + 0.018, stone)
    for (let k of [-1, 1]) {
      const edge = x + (k * w) / 2
      const roof = box(
        x + (k * w) / 4,
        y + h / 2,
        z - 4.45,
        Math.hypot(w / 2, h) + 0.48,
        0.24,
        8.95,
        0x514f52,
        slate
      )
      roof.rotation.z = -k * Math.atan2(h, w / 2)
      bar(edge, y, x, y + h, z + 0.105, 0.185, 0.32)
      bar(edge, y - 0.19, x, y + h - 0.19, z + 0.071, 0.08, 0.24, lead)
      ash(edge, y, z + 0.125, 0.32, 0.57, 0.42)
      finial(edge, y + 0.26, z + 0.12, 0.63)
    }
    ash(x, y + h - 0.08, z + 0.13, 0.33, 0.4, 0.45)
    finial(x, y + h + 0.08, z + 0.13, 1.2)
  }
  function wing(x, w, z, h, rise) {
    ash(x, h / 2 - 0.22, z - 4.6, w, h + 0.46, 9.2)
    for (let i of [0.12, 4.42, h - 0.22]) {
      ash(x, i, z, w + 0.22, 0.2, 0.39, lead)
      ash(x, i + 0.12, z + 0.05, w + 0.28, 0.068, 0.41, trim)
    }
    for (const k of [-1, 1]) {
      const cx = x + k * (w / 2 - 0.19)
      ash(cx, h * 0.49, z + 0.125, 0.44, h, 0.44)
      for (let j = 0; j < 16; j++) ash(cx, j * 0.57 + 0.18, z + 0.215, 0.61, 0.257, 0.3, 0xb4aa92)
      ash(cx, 0.45, z + 0.16, 0.73, 1.44, 0.7)
    }
    if (rise) {
      gable(x, z, w, h, rise)
      casement(x, h + 0.65, z, 2, 1.65)
    }
  }
  function spire(x, z, r, h, roofH) {
    const tower = shape(
      new T.CylinderGeometry(r, r * 1.04, h + 0.5, 10),
      grey,
      x,
      h * 0.5 - 0.25,
      z,
      stone
    )
    const uv = tower.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 3.2)
    for (let y of [4.37, 9, h - 0.45, h - 0.15, h + 0.06])
      tube(x, y, z, r * 1.15, 0.17, 0x737064, r * 1.07)
    for (let y of [2.1, 6.7, h - 1.8]) {
      for (let j = -1; j <= 1; j++) {
        const a = (j * pi) / 4
        const pane = plane(
          windows[2],
          x + Math.sin(a) * r,
          y,
          z + Math.cos(a) * r,
          0.68,
          1.98,
          0x807b74
        )
        pane.rotation.y = a
        for (let k of [-1, 1]) {
          let s = ash(
            x + Math.sin(a) * (r + 0.07),
            y + k * 1.03,
            z + Math.cos(a) * (r + 0.07),
            0.9,
            0.11,
            0.23,
            lead
          )
          s.rotation.y = a
        }
      }
    }
    tube(x, h + roofH / 2, z, 0.032, roofH, 0x232831, r * 1.28)
    for (let j = 0; j < 10; j++) {
      const a = j * 0.628
      const p = new T.Vector3(x + Math.sin(a) * r * 1.28, h, z + Math.cos(a) * r * 1.28)
      const d = new T.Vector3(x, h + roofH, z).sub(p)
      const m = tube(p.x + d.x / 2, p.y + d.y / 2, p.z + d.z / 2, 0.02, d.length(), lead, 0.048)
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    }
    finial(x, h + roofH, z, 0.9)
  }
  // Recessed wings behind three projecting gables, with offset towers and clustered flues.
  for (let k of [-1, 1]) {
    wing(k * 11.16, 4.8, -1.2, 8.42, 3.56)
    for (let y of [2.06, 6.22]) casement(k * 11.16, y, -1.2, 2, 2.52)
    wing(k * 5.97, 6.01, 1.07, 9.27, k < 0 ? 3.58 : 4.22)
    casement(k * 5.97, 2.13, 1.07, 3, 3.08)
    casement(k * 5.97, 6.74, 1.07, 3, 3.02)
    chimney(3.55 * k, -1.36, k < 0 ? 14.67 : 14.13)
    chimney(k * 8.63, -2.12, k < 0 ? 13.22 : 14.1)
    for (let j = 0; j < 7; j++) {
      vine(
        k * (3.1 + random() * 6),
        -0.55,
        1.44 + random() * 0.1,
        1.4 + random() * 2.3,
        1 + random() * 2.6
      )
    }
    vine(k * 8.42, -0.49, 1.58, 2.51, 7.52)
    vine(k * 3.62, -0.47, 1.59, 1.91, k < 0 ? 6.68 : 4)
    vine(k * 6.49, 6.4, 1.53, 3.26, 2.81, true)
  }
  spire(-9.72, 1.06, 1.67, 11.68, 4.56)
  spire(2.69, -0.48, 1.04, 13.46, 4.42)
  ash(0, 7.16, -1.49, 6.14, 5.2, 6.6)
  gable(0, 1.817, 6.14, 9.75, 4.23)
  casement(0, 10.46, 1.825, 2, 1.96)
  casement(0, 7.08, 1.82, 3, 2.83, true)
  // Pointed stone portal. The arch is built from successively recessed ribs.
  for (let k of [-1, 1]) {
    ash(k * 2, 2.26, 0.14, 2, 4.59, 0.39)
    ash(k * 2.427, 2.1, 1.117, 1.31, 5, 2.2)
    for (let j = 0; j < 4; j++) {
      const radius = 1.24 + j * 0.183,
        front = 2.01 + j * 0.1
      ash(k * radius, 1.29, front, 0.196, 2.6, 0.32, j % 2 ? trim : lead)
      for (let y of [0.18, 2.52]) ash(k * radius, y, front, 0.278, 0.23, 0.41)
      const at = (t) => [
        k * radius * (1 - t * t),
        2.59 + t * (1.44 + j * 0.157) + Math.sin(t * pi) * 0.114
      ]
      for (let q = 0; q < 12; q++) {
        const [x1, y1] = at(q / 12),
          [x2, y2] = at((q + 1) / 12)
        bar(x1, y1, x2, y2, front, 0.178, 0.327, j % 2 ? trim : lead)
        if (j === 3) {
          const base = 4.85
          ash(
            (x1 + x2) / 2,
            (base + y1) / 2,
            front - 0.31,
            Math.abs(x1 - x2) + 0.04,
            base - y1,
            0.46,
            0x979180
          )
        }
      }
    }
    ash(k * 2.7, 2.6, 2.26, 0.39, 5.3, 0.62)
    ash(k * 2.7, 0.37, 2.31, 0.68, 1.04, 0.79)
    finial(k * 2.7, 5.23, 2.26, 1.22)
    vine(k * 2.19, -0.48, 2.71, 1.13, 2.31)
    vine(k * 2.36, 3.88, 2.65, 1.06, 2.56, true)
  }
  ash(0, 4.94, 1.27, 6.25, 0.31, 2.43)
  ash(0, 5.16, 1.33, 6.39, 0.153, 2.48, trim)
  ash(0, 3.9, 0.068, 2.14, 1.58, 0.29, lead)
  box(0, 4.66, 1.13, 3.73, 0.15, 2.04, 0x322823, grain)
  ash(0, -0.12, 1.22, 3.86, 0.23, 2.49)
  for (let j = 0; j < 3; j++)
    ash(0, -0.174 - j * 0.151, 2.64 + j * 0.373, 4.07 + 0.41 * j, 0.314, 0.404, 0x888477)
  box(0, -0.594, 18, 82, 0.22, 76, 0x887454, earth)
  box(0, -0.525, 19, 3.61, 0.105, 32, 0x958877, path)
  // Iron sconces at the door and a pair of neglected boundary posts.
  function lantern(x, y, z) {
    tube(x, y - 0.31, z, 0.27, 0.13, iron, 0.13)
    tube(x, y + 0.36, z, 0.066, 0.245, iron, 0.353)
    orb(x, y + 0.53, z, 0.065, 0.09, 0.065, lead)
    tube(x, y, z, 0.228, 0.524, 0x251804, 0.176).material = lanternGlass
    for (let i = 0; i < 6; i++) {
      let a = (i * pi) / 3
      tube(x + 0.217 * Math.sin(a), y, z + 0.217 * Math.cos(a), 0.017, 0.58, iron)
    }
    glow(x, y, z + 0.2, 1.85)
  }
  const lanternGlass = new T.MeshBasicMaterial({ color: 0xffc379 })
  for (let k of [-1, 1]) {
    lantern(k * 2.36, 2.51, 2.93)
    box(k * 2.36, 2.18, 2.6, 0.084, 0.099, 0.74, iron)
    ash(k * 3.1, 0.66, 14, 0.79, 2.46, 0.8)
    ash(k * 3.1, 1.9, 14, 1, 0.21, 1.01)
    lantern(k * 3.1, 2.37, 14)
    for (let i = 0; i < 42; i++) {
      let x = k * (3.41 + 0.18 * i),
        h = 1.85 + 0.28 * Math.cos(i * 0.17) + 0.15 * random()
      let rail = tube(x, h / 2 - 0.5, 14, 0.02, h, iron)
      rail.rotation.z = (random() - 0.5) * 0.11
      tube(x - (Math.sin(rail.rotation.z) * h) / 2, h - 0.4, 14, 0.003, 0.25, iron, 0.073)
    }
    for (let y of [0.01, 1]) box(7.6 * k, y, 14, 8.49, 0.048, 0.073, iron)
    for (let i = 0; i < 23; i++) {
      const z = 3.42 + random() * 26
      plant(
        ivy,
        k * (2.33 + random() * 0.77),
        -0.54,
        z,
        1.84 + random(),
        0.51 + random() * 0.67,
        random() * 2.3,
        random() > 0.5,
        0x534837
      )
    }
    for (let j = 0; j < 18; j++) {
      const x = (5.1 + random() * 15) * k
      plant(ivy, x, -0.55, 2.93 + random() * 8, 4, 2.6, random(), j % 2, 0x62584b)
    }
  }
  // Leave a clean silhouette around the spires. Distant trees form several parallax layers.
  for (let j = 0; j < 33; j++) {
    let a = (2 * pi * j) / 33
    let h = 11 + random() * 15
    plant(oak, 32 * Math.sin(a), -0.86, 7 - 32 * Math.cos(a), h * 1.08, h, -a, j % 2, 0x302d2a)
  }
  for (let k of [-1, 1]) {
    plant(oak, k * 12, -0.51, 7, 17, 16, 0, k > 0, 0x746e5d)
    plant(oak, k * 8.18, -0.88, 15.2, 19.85, k > 0 ? 23.4 : 22.8, 0, k > 0, 0x564b39)
    plant(oak, k * 11.2, -0.6, 25.9, 16, 17, -k * 1.22, k < 0)
  }
  bake(outdoor)
  outdoor.add(sky)
  // A backlit figure behind the stone mullions disappears as the player crosses the gate.
  const shadow = paint(256, 512, (c) => {
    c.filter = 'blur(4px)'
    c.fillStyle = '#090607'
    c.fill(
      new Path2D(
        'M23 512 L51 347 Q53 243 74 200 L118 180 L111 149 L89 179 Q103 130 89 106 C69 9 179 14 170 103 L187 172 L158 141 L159 177 Q223 189 214 307 L235 512 Z'
      )
    )
  })
  const watcher = plane(shadow, 0, 6.9, 1.908, 1.15, 2.42, 0xffffff, true)
  watcher.material.transparent = true
  watcher.material.depthWrite = false
  let vanished = false
  const haze = paint(256, 128, (c) => {
    c.scale(2, 1)
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#c7d1d7ab')
    g.addColorStop(0.58, '#b6cfe439')
    g.addColorStop(1, '#afbfcd00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const mist = []
  for (let i = 0; i < 26; i++) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: haze,
        color: 0x83909c,
        depthWrite: false,
        opacity: 0.22,
        transparent: true,
        fog: false
      })
    )
    const x = (random() - 0.5) * 41
    s.position.set(x, random() * 0.89 - 0.14, random() * 20 + 3)
    s.scale.set(10 + random() * 12, random() * 1.7 + 1.2, 1)
    outdoor.add(s)
    mist.push([s, x])
  }
  const key = new T.DirectionalLight(0xffecd2, 1.17)
  key.position.set(-14, 18, 7)
  outdoor.add(key)
  return {
    ready() {
      for (let k of [-1, 1]) {
        prop(outdoor, 'angel', k * 4.52, -0.49, 4.1, 1.23, 2.79, 1.14, -k * 0.68)
        for (let j = 0; j < 3; j++)
          prop(outdoor, 'trunk', k * (5 + random() * 3), -0.58, 8 + j * 7, 2.43, 1.74, 1.38, j)
      }
    },
    weather(time, soft, z) {
      const t = soft ? 1 : time
      for (let [s, x] of mist) s.position.x = x + 2.6 * Math.sin(t * 0.135 + x * 1.3)
      if (z < 13.6) vanished = true
      watcher.visible = !soft && !vanished
      const blackout = vanished && !soft
      for (let m of candlePanes)
        m.emissiveIntensity = blackout
          ? 0
          : 0.94 + 0.08 * Math.sin(t * 6.89) + 0.12 * Math.cos(t * 7)
    }
  }
}
