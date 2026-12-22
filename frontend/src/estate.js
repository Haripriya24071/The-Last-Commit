import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { prop, surface } from './models'

const pi = Math.PI,
  rand = Math.random,
  vec = (...a) => new T.Vector3(...a)
const tex = (file) => {
  const t = new T.TextureLoader().load('/manor/' + file + '.jpg')
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const album = tex('album'),
  family = tex('family'),
  strip = tex('runner')
const photos = Array.from({ length: 6 }, (_, i) => {
  const t = album.clone()
  t.repeat.set(0.323, 0.481)
  t.offset.set(0.005 + (i % 3) / 3, i < 3 ? 0.51 : 0.01)
  return t
})
const velvet = surface('quatrefoil_jacquard_fabric', 2, 3)
const cloth = surface('dirty_carpet'),
  flaking = surface('weathered_peeling_timber')
const materials = new Map()
function material(color, map, glow = 0) {
  const key = color + ':' + map?.id + ':' + glow
  if (!materials.has(key))
    materials.set(
      key,
      new T.MeshStandardMaterial({
        color,
        map: map || null,
        normalMap: map?.userData.normal || null,
        roughness: 0.84,
        side: T.DoubleSide,
        emissive: glow ? 0xffffff : 0,
        emissiveMap: glow ? map : null,
        emissiveIntensity: glow
      })
    )
  return materials.get(key)
}
function group(host, x, y, z, yaw = 0) {
  const o = new T.Group()
  o.position.set(x, y, z)
  o.rotation.y = yaw
  host.add(o)
  return o
}
function mesh(host, geo, mat, x, y, z) {
  const o = new T.Mesh(geo, mat)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  host.add(o)
  return o
}
function box(host, x, y, z, w, h, d, mat) {
  return mesh(host, new T.BoxGeometry(w, h, d), mat, x, y, z)
}
function ellipse(host, x, y, z, a, b, c, mat) {
  const e = mesh(host, new T.SphereGeometry(1, 9, 7), mat, x, y, z)
  e.scale.set(a, b, c)
  return e
}
function stick(host, a, b, r, R, mat) {
  let dir = b.clone().sub(a),
    m = a.clone().lerp(b, 0.5)
  let o = mesh(host, new T.CylinderGeometry(R, r, dir.length(), 6), mat, ...m)
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), dir.normalize())
  return o
}
// Combine the hundreds of small pieces of each reusable prop before instancing it.
function batch(host) {
  const mats = new Map()
  host.updateMatrixWorld(true)
  host.traverse((m) => {
    if (!m.isMesh) return
    if (!mats.has(m.material)) mats.set(m.material, [])
    mats.get(m.material).push(m.geometry.applyMatrix4(m.matrixWorld))
  })
  host.clear()
  for (const [mat, geos] of mats) mesh(host, mergeGeometries(geos), mat, 0, 0, 0)
  return host
}
function drawing(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function decal(draw) {
  const map = drawing(512, 512, draw)
  const mat = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide
  })
  return mat
}
const web = decal((c) => {
  c.strokeStyle = '#cdcfbf8f'
  const points = Array.from({ length: 15 }, (_, i) => {
    const a = (i * pi) / 28,
      d = (0.66 + rand() * 0.32) * 500
    return [Math.cos(a) * d, Math.sin(a) * d]
  })
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i]
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(x * 0.46, y * 0.5 + 12, x, y)
    c.stroke()
    if (!i) continue
    const [X, Y] = points[i - 1]
    for (let j = 1; j < 24; j++) {
      if (rand() < 0.15) continue
      let a = j / 24
      c.beginPath()
      c.moveTo(X * a, Y * a)
      c.quadraticCurveTo(((x + X) * a) / 2 - 10, ((y + Y) * a) / 2 + 14, x * a, y * a)
      c.stroke()
    }
  }
})
const blood = decal((c) => {
  c.fillStyle = '#380006dc'
  for (let i = 0; i < 550; i++) {
    let angle = rand() * 2 * pi,
      r = 218 * rand() ** 3
    c.beginPath()
    c.ellipse(
      246 + r * Math.cos(angle),
      253 + Math.sin(angle) * r * 0.65,
      rand() * (r < 80 ? 41 : 8),
      rand() * (r < 80 ? 22 : 5),
      angle,
      0,
      2 * pi
    )
    c.fill()
  }
})
const shadow = decal((c) => {
  let g = c.createRadialGradient(256, 256, 0, 256, 256, 254)
  g.addColorStop(0, '#000f')
  g.addColorStop(0.5, '#0009')
  g.addColorStop(1, '#0000')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)
})
function flat(host, x, y, z, w, h, mat, a = 0) {
  let o = mesh(host, new T.PlaneGeometry(w, h), mat, x, y, z)
  o.castShadow = false
  o.rotation.order = 'YXZ'
  o.rotation.x = -pi / 2
  o.rotation.y = a
  o.raycast = () => {}
  return o
}
const oldGold = material(0xc29853),
  oak = material(0x402a21),
  dark = material(0x170f0c)
function bouquet() {
  const g = new T.Group(),
    twig = material(0x55402a),
    leaf = material(0x62502c)
  let petals = [0x58000c, 0x921a1b, 0x380609, 0x8c5235].map((n) => material(n))
  for (let j = 0; j < 21; j++) {
    let a = j * 2.4,
      r = 0.08 + 0.26 * rand(),
      dx = Math.sin(a),
      dz = Math.cos(a)
    let start = vec(0, 0, 0),
      elbow = vec(dx * r * 0.47, 0.28 + rand() * 0.15, dz * r * 0.47)
    let tip = vec(dx * r, 0.34 + rand() * 0.4 - r * 0.51, dz * r)
    stick(g, start, elbow, 0.006, 0.004, twig)
    stick(g, elbow, tip, 0.004, 0.002, twig)
    for (let k of [-1, 1]) {
      const end = elbow.clone().add(vec(k * 0.07, 0.04, rand() * 0.1 - 0.05))
      stick(g, elbow, end, 0.002, 0.001, twig)
      ellipse(g, end.x, end.y - 0.033, end.z, 0.019, 0.052, 0.004, leaf).rotation.z = k * 0.57
    }
    if (j % 4 === 0) continue
    const rose = group(g, ...tip, a)
    rose.rotation.x = rand() * 1.65 + 0.4
    for (let p = 0; p < 15; p++) {
      let angle = p * 2.4,
        R = 0.008 + p * 0.0029
      const petal = ellipse(
        rose,
        Math.cos(angle) * R,
        -p * 0.0018,
        Math.sin(angle) * R,
        0.031,
        0.038,
        0.008,
        petals[(j + (p % 2)) % 4]
      )
      petal.rotation.order = 'YXZ'
      petal.rotation.y = pi / 2 - angle
      petal.rotation.x = rand() * 0.98
    }
  }
  return batch(g)
}
const roses = bouquet()
function flowers(host, x, y, z) {
  prop(host, 'urn', x, y, z, 0.345, 0.525, 0.345)
  let o = roses.clone()
  o.position.set(x, y + 0.435, z)
  o.rotation.y = rand() * 6.28
  host.add(o)
  flat(host, x + 0.08, y + 0.003, z, 0.66, 0.42, blood)
}
function picture(host, id, x, y, z, w, h, tilt = 0) {
  const frame = group(host, x, y, z)
  frame.rotation.z = tilt
  const fancy = id === -1 || id % 2 === 1
  const art = id === -1 ? family : photos[id % 6]
  const scale = id === -1 ? 0.15 : 0.066
  prop(frame, fancy ? 'ornate' : 'classic', 0, -h / 2, 0, w, h, scale)
  // Mount the prints just proud of the canvas, inside the gilt moulding.
  const photo = mesh(
    frame,
    new T.PlaneGeometry(w * 0.824, h * 0.818),
    material(0xb59d8a, art, id === -1 ? 0.51 : 0.28),
    0,
    0,
    scale * 0.51
  )
  photo.castShadow = false
  return frame
}
function nameplate(host, room) {
  const t = drawing(768, 192, (c, w, h) => {
    let g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#241710')
    g.addColorStop(0.5, '#483020')
    g.addColorStop(1, '#130f0b')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = rand() > 0.5 ? '#b6945814' : '#0002'
      c.fillRect(rand() * w, rand() * h, rand() * 22, 1)
    }
    c.strokeStyle = '#cca46a'
    c.lineWidth = 5
    c.strokeRect(6, 6, w - 12, h - 12)
    c.lineWidth = 2
    c.strokeRect(16, 16, w - 32, h - 32)
    c.fillStyle = '#ffe2ac'
    c.font = 'bold 71px Georgia'
    c.textAlign = 'center'
    c.fillText(room.name.toUpperCase(), w / 2, 104, w - 65)
    c.font = '38px monospace'
    c.fillStyle = '#f3d7a1'
    c.fillText('/' + room.folder, w / 2, 157, w - 78)
  })
  const m = new T.MeshBasicMaterial({ map: t })
  // Double-sided projecting blades can be read from either direction down the hall.
  const g = group(host, 1.2, 2.53, 0.87, pi / 2)
  box(g, 0, 0, 0, 1.35, 0.353, 0.065, oldGold)
  for (let k of [-1, 1]) {
    mesh(g, new T.PlaneGeometry(1.32, 0.33), m, 0, 0, k * 0.035).rotation.y = k < 0 ? pi : 0
    stick(g, vec(k * 0.5, 0.18, 0), vec(k * 0.5, 0.48, 0), 0.012, 0.012, oldGold)
  }
  box(g, 0, 0.48, 0, 1.59, 0.048, 0.064, dark)
}
function corpse() {
  const g = new T.Group()
  const skin = material(0x978878),
    nail = material(0x403534)
  // Anatomical cross sections from the bound feet up to the covered head.
  const profile = [
    [-1, 0.04, 0.03],
    [-0.935, 0.133, 0.16],
    [-0.84, 0.125, 0.135],
    [-0.78, 0.103, 0.1],
    [-0.56, 0.167, 0.114],
    [-0.43, 0.148, 0.105],
    [-0.28, 0.187, 0.15],
    [-0.12, 0.225, 0.163],
    [0.04, 0.239, 0.178],
    [0.19, 0.214, 0.16],
    [0.41, 0.274, 0.21],
    [0.536, 0.286, 0.185],
    [0.61, 0.256, 0.144],
    [0.667, 0.115, 0.104],
    [0.714, 0.104, 0.117],
    [0.78, 0.128, 0.145],
    [0.835, 0.132, 0.16],
    [0.93, 0.114, 0.11],
    [0.99, 0.048, 0.043],
    [1, 0.006, 0.01]
  ]
  const ps = [],
    uv = [],
    idx = [],
    colors = [],
    N = 60,
    L = 160
  for (let j = 0; j <= L; j++) {
    const z = (2 * j) / L - 1
    let i = 1
    while (profile[i][0] < z) i++
    const [a, w1, h1] = profile[i - 1],
      [b, w2, h2] = profile[i],
      p = (z - a) / (b - a)
    let w = w1 + (w2 - w1) * p,
      h = h1 + (h2 - h1) * p
    for (let k = 0; k <= N; k++) {
      const t = (2 * pi * k) / N,
        F =
          0.009 * Math.sin(t * 12 + z * 13) +
          0.003 * Math.cos(t * 33 - z * 27) +
          0.006 * Math.sin(t * 5 + z * 41)
      const x = (w + F) * Math.sin(t),
        nose = 0.046 * Math.exp(-((z - 0.821) ** 2 + x * x) * 1250)
      let y = (h + F) * Math.cos(t) + h * 0.88 + (Math.cos(t) > 0 ? nose : 0)
      ps.push(x + 0.04 * Math.sin(3 * z), Math.max(0.006, y), z)
      uv.push((k / N) * 2, (j / L) * 3)
      const stain =
        Math.exp(-((z - 0.44) ** 2 * 39 + (x + 0.068) ** 2 * 55)) +
        0.8 * Math.exp(-((z - 0.75) ** 2 * 380 + x * x * 135))
      const dirt = Math.max(
        0.12,
        0.75 + F * 8 + rand() * 0.12 - 0.09 * Math.cos(z * 32 + t) - stain * 0.54
      )
      colors.push(
        dirt + stain * 0.086,
        Math.max(0.02, dirt - stain * 0.25),
        Math.max(0.018, dirt - stain * 0.27)
      )
      let q = j * (N + 1) + k
      if (j && k) idx.push(q - N - 2, q - N - 1, q, q - N - 2, q, q - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(ps, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const sheet = material(0xc2b799, cloth).clone()
  sheet.map = null
  sheet.vertexColors = true
  // Separate the shroud at the hips with a weighted joint. Ropes and arm follow the spine.
  const spine = group(g, 0, 0, 0)
  spine.name = 'spine'
  const skinIndex = [],
    skinWeight = []
  for (let i = 0; i < ps.length; i += 3) {
    const w = T.MathUtils.smoothstep(ps[i + 2], -0.12, 0.15)
    skinIndex.push(0, 1, 0, 0)
    skinWeight.push(1 - w, w, 0, 0)
  }
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndex, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWeight, 4))
  mesh(g, geo, sheet, 0, 0, 0)
  for (const z of [-0.77, 0.19, 0.66]) {
    const n = profile.reduce((a, b) => (Math.abs(b[0] - z) < Math.abs(a[0] - z) ? b : a))
    for (let i = 0; i < 3; i++) {
      const o = mesh(
        z < 0 ? g : spine,
        new T.TorusGeometry(1, 0.036, 6, 48),
        oak,
        0.04 * Math.sin(z * 3),
        n[2] * 0.88,
        z + i * 0.011
      )
      o.scale.set(n[1] + 0.012, n[2] + 0.017, 0.159)
      o.rotation.x = 0.06 * i
    }
  }
  // A slack arm and curled fingers extend from the shroud.
  let e = vec(0.225, 0.085, 0.185),
    w = vec(0.485, 0.047, 0.08)
  stick(spine, e, w, 0.065, 0.031, skin)
  ellipse(spine, 0.533, 0.041, 0.064, 0.078, 0.033, 0.048, skin)
  for (let i = 0; i < 5; i++) {
    let u = vec(0.563, 0.041, 0.021 + i * 0.021),
      v = u.clone().add(vec(0.051, 0.002, (i - 2) * 0.009)),
      end = v.clone().add(vec(0.034 - i * 0.003, -0.025, 0.004))
    if (!i) {
      u.x -= 0.036
      v.x -= 0.047
      end.x -= 0.064
      end.z -= 0.017
    }
    stick(spine, u, v, 0.012, 0.0095, skin)
    stick(spine, v, end, 0.01, 0.007, skin)
    ellipse(spine, end.x, end.y + 0.005, end.z, 0.008, 0.004, 0.005, nail)
  }
  return g
}
const shroud = corpse()
function articulatedBody() {
  const body = shroud.clone()
  const sheet = body.children.find((m) => m.geometry?.attributes.skinIndex)
  const skin = new T.SkinnedMesh(sheet.geometry, sheet.material)
  skin.castShadow = skin.receiveShadow = true
  skin.frustumCulled = false
  body.remove(sheet)
  const hip = new T.Bone(),
    spine = new T.Bone()
  hip.add(spine)
  skin.add(hip)
  skin.bind(new T.Skeleton([hip, spine]))
  body.add(skin)
  spine.add(body.getObjectByName('spine'))
  return { body, spine }
}
function remains(host, x, z, yaw) {
  const g = group(host, x, 0, z, yaw)
  flat(g, 0, 0.026, 0, 1.3, 2.84, shadow)
  flat(g, 0.08, 0.029, 0.52, 1.42, 1.45, blood)
  g.add(shroud.clone())
  return g
}
const letter = drawing(196, 256, (c, w, h) => {
  c.fillStyle = '#c9b897'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#554035'
  for (let j = 0; j < 15; j++)
    for (let i = 0; i < 18; i++)
      c.fillRect(21 + i * 8, 29 + 12 * j + rand() * 3, rand() * 8, rand() * 3)
  c.fillStyle = '#72291b'
  c.beginPath()
  c.arc(154, 223, 16, 0, 2 * pi)
  c.fill()
})
function litter() {
  const g = new T.Group()
  for (let j = 0; j < 60; j++) {
    let x = (rand() > 0.5 ? 1 : -1) * (0.64 + rand() * 1.8),
      z = -0.1 - rand() * 7.8
    if (j % 6 === 0)
      flat(g, x, 0.026 + rand() * 0.01, z, 0.172, 0.23, material(0x998469, letter), rand() * 6.28)
    else
      box(
        g,
        x,
        0.032,
        z,
        0.03 + rand() * 0.078,
        0.013,
        0.034 + rand() * 0.12,
        j % 4 ? oak : oldGold
      ).rotation.y = rand() * 6.28
  }
  return batch(g)
}
const scraps = litter()
function clutter(host, n) {
  host.add(scraps.clone())
  for (let k of [-1, 1]) {
    const corner = mesh(
      host,
      new T.PlaneGeometry(1.7, 1.48),
      web,
      2.08 * k,
      3.68,
      k === 1 ? -2.25 : -6.15
    )
    corner.rotation.y = k < 0 ? 0 : pi
    corner.castShadow = false
    corner.raycast = () => {}
  }
  flat(host, (n % 2 ? 1 : -1) * 0.86, 0.024, -3.2, 1.2, 1.7, blood, n * 0.5)
}
export function gallery(host, n, f, rooms, depth) {
  clutter(host, n + f)
  for (let k of [-1, 1]) {
    const side = group(host, k * 3, 0, -4, (-k * pi) / 2)
    const room = rooms.find((r) => r.k === k && r.z === -4 - n * 8 && r.floor === f)
    if (room) nameplate(side, room)
    const seed = n * 2 + f + (k > 0 ? 1 : 0)
    for (let sign of [-1, 1]) {
      const x = sign * 2.38,
        which = seed + (sign > 0 ? 1 : 0)
      picture(side, which, x, 2.52, 0.221, 1.04, 1.24, (rand() - 0.5) * 0.14)
      picture(side, which + 3, x + sign * 0.774, 2.08, 0.204, 0.4, 0.53, 0.1 * sign)
      picture(side, which + 4, x + sign * 0.782, 2.76, 0.197, 0.47, 0.52, -0.072 * sign)
      flat(side, x, 0.018, 0.46, 2.35, 1.54, shadow)
      if (f && n * 8 + 8 === depth && k * sign === -1) {
        continue
      }
      if (sign === 1) {
        prop(side, 'console', x, 0, 0.53, 1.62, 0.94, 0.57)
        flowers(side, x + 0.25, 0.94, 0.56)
        prop(side, 'keepsake', x - 0.38, 0.94, 0.48, 0.28, 0.34, 0.094, 0.2)
        prop(side, 'brass', x - 0.6, 0.94, 0.63, 0.26, 0.32, 0.16)
      } else if (which % 3 === 0) {
        prop(side, 'stand', x, 0, 0.56, 0.65, 0.9, 0.59)
        prop(side, 'bust', x, 0.9, 0.56, 0.53, 0.75, 0.39, -0.23)
      } else if (which % 3 === 1) {
        prop(side, 'fauteuil', x, 0, 0.66, 0.94, 1.15, 0.78, 0.21)
      } else {
        prop(side, 'wheelchair', x, 0, 0.73, 0.76, 1.06, 1.02, -0.42)
      }
    }
  }
  if (!n && !f) host.userData.body = remains(host, 1.28, -2.38, pi + 0.24)
  else if ((n + f) % 2 === 1) remains(host, -1.25, -5.86, 0.23)
}
export function landing(host) {
  const photo = picture(host, -1, 0, 6.9, -10.62, 4.8, 3.37)
  for (let k of [-1, 1]) {
    const landingSide = group(host, k * 2.75, 4.6, -8, (-k * pi) / 2)
    for (let i = 0; i < 4; i++)
      picture(
        landingSide,
        2 * i + (k === 1 ? 1 : 0),
        k * (i * 2.26 - 0.81),
        2.32,
        0.12,
        1.48,
        1.71,
        0.033 * k
      )
    prop(host, 'stand', k * 2.27, 4.6, -10.03, 0.66, 0.91, 0.63)
    flowers(host, k * 2.27, 5.51, -10.03)
  }
  return photo
}
export function roomHistory(room) {
  const g = room.g
  room.paintings = []
  clutter(g, room.index)
  for (let k of [-1, 1]) {
    const side = group(g, k * 2.72, 0, -3.38, (-k * pi) / 2)
    if (room.theme !== 2)
      room.paintings.push(
        picture(side, room.index + (k === 1 ? 1 : 0), 0, 2.61, 0.065, 1.06, 1.35, k * 0.07)
      )
  }
  if (room.theme === 1 || room.theme === 4) room.remains = remains(g, -0.83, -3.56, -0.33)
  if (room.theme === 5) {
    const body = group(g, -1.99, 0.57, -1.88)
    body.scale.setScalar(0.91)
    const patient = articulatedBody()
    body.add(patient.body)
    room.spine = patient.spine
  }
}
export {
  strip,
  flaking,
  velvet,
  group,
  material,
  mesh,
  box,
  picture,
  drawing,
  decal,
  letter,
  blood,
  flat,
  batch,
  oldGold,
  oak,
  dark
}
