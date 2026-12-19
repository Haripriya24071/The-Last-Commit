import * as T from 'three'
import {
  group,
  material,
  mesh,
  box,
  picture,
  decal,
  letter,
  blood,
  flat,
  batch,
  oldGold,
  oak,
  dark,
  velvet,
  flaking
} from './estate'

const { sin, cos, PI } = Math
const smooth = T.MathUtils.smoothstep
const atlas = new T.TextureLoader().load('/manor/haunts.webp')
atlas.colorSpace = T.SRGBColorSpace
const prints = Array.from({ length: 6 }, (_, id) => {
  const t = atlas.clone()
  t.repeat.set(0.324, 0.49)
  t.offset.set(0.005 + (id % 3) / 3, id < 3 ? 0.505 : 0.005)
  return t
})
const timber = material(0x655444, flaking),
  brass = material(0x866342, flaking)
const sides = [-1, 1]
const hand = decal((c) => {
  c.fillStyle = '#420906db'
  function print(x, y, w, h, a) {
    c.beginPath()
    c.ellipse(x, y, w, h, a, 0, 2 * PI)
    c.fill()
  }
  print(238, 276, 89, 97, -0.2)
  print(344, 240, 29, 88, 0.59)
  for (let i = 0; i < 4; i++)
    print(153 + i * 47, 141 - 31 * sin(i), 18, 65 + 10 * sin(i), -0.28 + i * 0.149)
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 3900; i++)
    c.fillRect(Math.random() * 480, Math.random() * 400, Math.random() * 6, Math.random() * 7)
  c.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 80; i++)
    print(168 + 140 * Math.random(), 330, Math.random() * 2, Math.random() ** 3 * 182, 0.035)
})
function backdrop(host, kind) {
  const dye = [0x60272b, 0x4b4436, 0x362434, 0x21383a, 0x544533, 0x672630, 0x353048, 0x3e4737][kind]
  const curtains = material(dye, velvet)
  if (kind !== 1 && kind !== 4 && kind !== 7) {
    // Deep, scalloped folds, with torn hems pooled on the floor.
    for (const k of sides) {
      const fabric = new T.PlaneGeometry(1, 1, 80, 32),
        v = fabric.attributes.position
      for (let i = 0; i < v.count; i++) {
        const u = v.getX(i) + 0.5,
          h = v.getY(i) + 0.5
        const fold = u * 39 + sin(h * 5 + u) * 0.7
        v.setXYZ(
          i,
          k * (0.86 + 1.6 * u + 0.44 * sin(h * PI) * (1 - u)),
          0.025 + 4.27 * h + (1 - h) ** 9 * (0.07 + 0.11 * cos(fold) + 0.45 * Math.random() ** 12),
          -7.37 + 0.12 * sin(fold) + 0.05 * sin(2 * fold) + 0.35 * (1 - h) ** 6
        )
      }
      fabric.computeVertexNormals()
      mesh(host, fabric, curtains, 0, 0, 0)
      for (let i = 0; i < 3; i++)
        box(host, k * 1.87, 1.64 + i * 0.036, -7.16, 1.2, 0.024, 0.03, brass).rotation.z = k * 0.12
    }
    box(host, 0, 4.21, -7.23, 5.1, 0.19, 0.14, timber)
    for (let i = 0; i < 3; i++) {
      const swag = mesh(host, new T.SphereGeometry(1, 24, 12), curtains, (i - 1) * 1.41, 4.24, -7.2)
      swag.scale.set(0.96, 0.4, 0.145)
    }
  }
  for (let i = 0; i < 6; i++) {
    const o = mesh(
      host,
      new T.PlaneGeometry(0.27, 0.36),
      hand,
      (i % 2 ? 1 : -1) * (0.38 + 0.2 * (i % 3)),
      1.77 + 0.29 * i,
      -7.635
    )
    o.rotation.z = sin(i + kind) * 0.7
    o.castShadow = false
  }
}
// Books leave the shelves in a wave, fall under gravity, then skid along the runner.
function library(host) {
  const items = []
  for (let i = 0; i < 11; i++) {
    const k = i % 2 ? 1 : -1
    const book = group(host, 2.27 * k, 0, 0)
    const cover = material([0x5e1517, 0x282922, 0x4e3628][i % 3], flaking)
    box(book, 0, 0, 0, 0.23, 0.066, 0.322, material(0xc6ac85))
    for (let s of sides) box(book, 0, s * 0.04, 0, 0.25, 0.014, 0.34, cover)
    box(book, -0.125, 0, 0, 0.021, 0.096, 0.34, cover)
    box(book, -0.138, 0, 0.11, 0.005, 0.092, 0.009, oldGold)
    items.push(book)
  }
  return (t) =>
    items.forEach((book, i) => {
      const k = i % 2 ? 1 : -1,
        h = 1.47 + 0.49 * (i % 4)
      const age = Math.max(0, t - i * 0.067),
        fall = (0.9 + Math.sqrt(0.81 + 19.62 * (h - 0.09))) / 9.81
      const p = Math.min(1, age / fall)
      book.position.set(
        k * (2.27 - (1.86 + 0.83 * sin(i * 31)) * p),
        Math.max(0.084, h + 0.9 * age - 4.905 * age * age),
        (k === 1 ? -2.1 : -4.5) + 0.73 * cos(i * 7) + p * 0.47
      )
      book.rotation.set(p * 2 * PI, p * i * 0.79, ((1 - p) * k * PI) / 2)
    })
}
function cellar(host, room) {
  const boards = []
  for (let j = 0; j < 5; j++) {
    const b = group(host, 0, 1.48 + 0.54 * j, -7.095)
    box(b, 0, 0, 0, 3.4, 0.21, 0.087, timber)
    for (let k of sides) box(b, k * 1.42, 0, 0.05, 0.04, 0.04, 0.02, dark)
    boards.push(b)
  }
  flat(host, -0.74, 0.026, -4.1, 1.75, 3.49, blood, 0.27)
  return (t) => {
    const hit = t < 0 ? 0 : Math.exp(-2.6 * t) * sin(39 * t)
    boards.forEach((b, j) => {
      b.rotation.z = 0.22 * sin(j * 5 + 1) + hit * 0.12 * cos(j)
      b.position.z = -7.095 + 0.21 * hit * cos(j * 4)
    })
    room.remains.position.z = -3.56 - 0.97 * smooth(t, 0.76, 1.03)
    room.remains.rotation.y = -0.33 + 0.54 * smooth(t, 0.76, 1.1)
  }
}
function chapel(host) {
  const crosses = []
  for (const side of sides) {
    for (let j = 0; j < 5; j++) {
      const cross = group(
        host,
        side * 2.61,
        3.07 + sin(j * 3.7) * 0.2,
        -1.06 - j * 1.32,
        (-side * PI) / 2
      )
      const scale = j === 2 ? 1.26 : 0.58
      cross.scale.setScalar(scale)
      box(cross, 0, 0, 0, 0.155, 1.56, 0.09, oak)
      box(cross, 0, 0.334, 0, 0.95, 0.16, 0.089, oak)
      box(cross, 0, 0, 0.051, 0.042, 1.45, 0.014, oldGold)
      box(cross, 0, 0.334, 0.051, 0.86, 0.042, 0.014, oldGold)
      crosses.push(cross)
    }
  }
  return (t) =>
    crosses.forEach((o, i) => {
      const u = Math.max(0, t - (i % 5) * 0.145)
      o.rotation.z =
        (i < 5 ? -1 : 1) * (PI * smooth(u, 0, 0.44) + sin(u * 14) * Math.exp(-u * 2) * 0.42)
    })
}
function study(host, room) {
  const pendulums = []
  for (let i = 0; i < 7; i++) {
    const k = i % 2 ? -1 : 1,
      l = 1.18 + 0.56 * cos(i * 3.6)
    const arm = group(host, k * (1.12 + 0.4 * sin(i * 3.6)), 4.34, -0.93 - i * 0.86)
    box(arm, 0, -l / 2, 0, 0.024, l, 0.024, oldGold)
    const weight = mesh(arm, new T.CylinderGeometry(0.187, 0.187, 0.065, 32), brass, 0, -l, 0)
    weight.rotation.x = PI / 2
    mesh(arm, new T.TorusGeometry(0.164, 0.012, 6, 32), oldGold, 0, -l, 0.035)
    pendulums.push(arm)
  }
  return (t, now) => {
    pendulums.forEach(
      (p, i) =>
        (p.rotation.z =
          sin(now * 2.67 + i * 2 + Math.max(0, t) * 4) *
          (0.13 + 0.69 * smooth(t, 0, 1.43)) *
          (1 - smooth(t, 1.45, 1.65)))
    )
    room.seat.rotation.y = PI - 0.26 - PI * smooth(t, 1.45, 1.7)
  }
}
function attic(host) {
  const cage = new T.Group()
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    box(cage, 0.224 * sin(a), 0.32, 0.224 * cos(a), 0.012, 0.64, 0.012, brass)
    const rib = box(cage, 0.115 * sin(a), 0.747, 0.115 * cos(a), 0.012, 0.314, 0.012, brass)
    rib.rotation.order = 'YXZ'
    rib.rotation.set(-0.81, a, 0)
  }
  for (let h of [0, 0.09, 0.59, 0.64])
    mesh(cage, new T.TorusGeometry(0.226, 0.02, 8, 24), brass, 0, h, 0).rotation.x = PI / 2
  mesh(cage, new T.CylinderGeometry(0.24, 0.235, 0.054, 24), dark, 0, 0, 0)
  batch(cage)
  const cages = []
  for (let i = 0; i < 8; i++) {
    const length = 1.29 + 0.85 * (1 + sin(i * 2.19)) * 0.5
    const hook = group(host, (i % 2 ? 1 : -1) * (1.31 + 0.38 * sin(i * 5)), 4.39, -1.04 - 0.73 * i)
    const body = cage.clone()
    body.position.y = -length
    hook.add(body)
    box(hook, 0, -(length - 0.84) / 2, 0, 0.018, length - 0.84, 0.018, oak)
    cages.push(hook)
  }
  return (t, now) =>
    cages.forEach((o, i) => {
      o.rotation.z =
        0.048 * sin(now * 2 + i) + (t < 0 ? 0 : 0.67 * sin(t * 3.8 + i) * Math.exp(-t * 0.48))
    })
}
function guest(host, room) {
  for (const z of [-3.27, -0.48]) {
    box(host, -1.29, 1.71, z, 0.079, 3.42, 0.079, timber)
    box(host, -2, 3.38, z, 1.51, 0.14, 0.13, timber)
  }
  box(host, -1.29, 3.38, -1.88, 0.12, 0.14, 2.94, timber)
  for (let i = 0; i < 14; i++)
    box(
      host,
      -1.29,
      3.22,
      -0.59 - i * 0.203,
      0.125,
      0.47 + 0.17 * sin(i * 1.37),
      0.23,
      material(0x56172a, velvet)
    )
  return (t, now) => {
    room.spine.rotation.order = 'YXZ'
    room.spine.rotation.y = -0.31 * smooth(t, 0.22, 0.75) * (1 - smooth(t, 3, 3.49))
    room.spine.rotation.x =
      -1.37 * smooth(t, 0, 0.31) + 1.36 * smooth(t, 3, 3.48) + 0.014 * sin(now * 4)
  }
}
function reading(host) {
  const frames = []
  for (const k of sides) {
    for (let i = 0; i < 4; i++) {
      const g = group(host, k * 2.24, 3.25, -1.56 - i * 1.48, (-k * PI) / 2)
      const frame = picture(g, i + (k > 0 ? 1 : 0), 0, 0, 0, 0.85, 1.09, 0.06 * i)
      frames.push(frame)
    }
  }
  return (t) =>
    frames.forEach((f, i) => {
      const u = Math.max(0, t - i * 0.09)
      f.rotation.z = 0.06 * (i % 4) + 0.7 * sin(u * 9) * Math.exp(-u * 1.2)
      f.position.z = 1.31 * smooth(u, 0, 0.59)
      f.position.y = -3.13 * smooth(u, 0, 0.69)
      f.rotation.x = (-PI / 2) * smooth(u, 0.38, 0.72)
    })
}
function archives(host) {
  const sheets = []
  for (let i = 0; i < 24; i++) {
    const k = i % 2 ? 1 : -1
    const o = mesh(
      host,
      new T.PlaneGeometry(0.32, 0.44),
      material(0xc1aa91, letter),
      k * (1.38 + 0.5 * sin(i * 4)),
      3.11 + 0.42 * cos(i * 1.8),
      -1.21 - i * 0.22
    )
    box(
      host,
      o.position.x,
      (4.45 + o.position.y) / 2,
      o.position.z,
      0.008,
      4.45 - o.position.y,
      0.008,
      oak
    )
    sheets.push([o, o.position.clone()])
  }
  return (t, now) =>
    sheets.forEach(([o, p], i) => {
      const u = Math.max(0, t - (i % 7) * 0.07)
      const s = smooth(u, 0, 1.75)
      o.rotation.set(
        (PI / 2) * s + sin(u * 10 + i) * sin(s * PI),
        i * 0.7 + s * 5,
        0.14 * sin(now * 3 + i) * (1 - s),
        'YXZ'
      )
      o.position.set(
        p.x * (1 - 0.96 * s) + 0.51 * sin(i + 5 * u) * sin(s * PI),
        p.y * (1 - s) + 0.044 * s,
        p.z + s * 0.89
      )
    })
}

// Timings vary between rooms. A short stay near the door also starts the encounter.
const scenes = [
  [library, 0, 'volumes', 0.81, 0x80bce9],
  [cellar, 1, 'pounding', 1.32, 0x97b998],
  [chapel, 2, 'knell', 1.74, 0xc89aff],
  [study, 3, 'ticks', 0.72, 0x91d4dc],
  [attic, 4, 'rattle', 1.26, 0xc6d0de],
  [guest, 5, 'choke', 1.01, 0xff7679],
  [reading, 3, 'slam', 1.48, 0xb39bff],
  [archives, 1, 'paper', 0.68, 0x9bcbba]
]
export function hauntRoom(room) {
  const kind = room.name === 'Reading room' ? 6 : room.name === 'Archives' ? 7 : room.theme
  const [build, print, cue, delay, tint] = scenes[kind]
  const host = group(room.g, 0, 0, 0)
  backdrop(host, kind)
  const act = build(host, room)
  const glass = new T.MeshBasicMaterial({
    map: prints[print],
    transparent: true,
    opacity: 0,
    depthWrite: false
  })
  const ghost = mesh(host, new T.PlaneGeometry(2.394, 3.05), glass, 0, 2.57, -7.64)
  ghost.castShadow = false
  // Dressing must never intercept a search ray, even when it crosses the camera.
  host.traverse((o) => (o.raycast = () => {}))
  let elapsed = 0,
    started = false
  act(-1, 0)
  return ({ dt, time, depth, soft, dread, moon, lamps, beam, torch }) => {
    moon.color.set(tint)
    if (soft) {
      glass.opacity = 0
      act(-1, 0)
      return
    }
    if (dread.active) return
    if (depth > 0.42 || started) elapsed += dt
    const t = elapsed - delay
    if (t >= 0 && !started) {
      started = true
      dread.play(cue, 0.78, 0.97 + 0.04 * (room.index % 3))
    }
    act(t, time)
    // Drop the lanterns just before the impact. Keep the player's light for searching.
    const dip = smooth(t, -0.21, -0.05) * (1 - smooth(t, 0.03, 1.56))
    const flash = smooth(t, 0, 0.065) * (1 - smooth(t, 0.12, 0.77))
    const after = 1 - smooth(t, 2.71, 3.85)
    glass.opacity = 0.055 + smooth(t, 0, 0.09) * (0.18 + 0.76 * after)
    for (const lamp of lamps) lamp.intensity *= 1 - 0.96 * dip
    torch.intensity *= 1 - 0.72 * dip
    beam.intensity *= 1 - 0.81 * dip
    if (kind === 5) {
      // Keep the bedside lit while the rest of the room goes dark.
      const bedside = lamps[0]
      bedside.position.copy(room.g.localToWorld(new T.Vector3(-0.92, 1.94, -2.67)))
      bedside.intensity = 1.3 + 3.4 * smooth(t, 0, 0.26) * (1 - smooth(t, 3, 3.5))
    }
    moon.intensity = 14 * (1 - dip) + 99 * flash
  }
}
