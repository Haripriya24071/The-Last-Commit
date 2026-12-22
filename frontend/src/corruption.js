import * as T from 'three'
import { surface, prop } from './models'
import { height } from './layout'

const V = T.Vector3,
  pi = Math.PI
function mesh(parent, geo, material, x, y, z) {
  const obj = new T.Mesh(geo, material)
  obj.position.set(x, y, z)
  parent.add(obj)
  obj.castShadow = obj.receiveShadow = true
  return obj
}
function box(p, m, x, y, z, w, h, d) {
  return mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z)
}
function mat(color, map) {
  return new T.MeshStandardMaterial({
    color,
    map: map || null,
    normalMap: map?.userData.normal || null,
    side: T.DoubleSide
  })
}
function ball(p, m, x, y, z, w, h, d) {
  const o = mesh(p, new T.SphereGeometry(1, 24, 18), m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
function limb(p, m, a, b, r, s) {
  const v = new V(...a),
    d = new V(...b).sub(v)
  const o = mesh(p, new T.CylinderGeometry(s, r, d.length(), 10), m, ...v.addScaledVector(d, 0.5))
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize())
}
// A pleated burial gown, a hood and two separately articulated arms.
export function widow(scene) {
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group()
  scene.add(root)
  root.add(body)
  body.add(head)
  head.position.set(0, 2, 0.18)
  const cloth = mat(0x211e22, surface('dirty_carpet', 3, 2)),
    bone = mat(0xb6a397, surface('damaged_plaster')),
    black = mat(0x060406)
  const skirt = new T.CylinderGeometry(0.23, 0.51, 1.8, 120, 42, true),
    v = skirt.attributes.position
  for (let i = 0; i < v.count; i++) {
    const h = v.getY(i) / 1.8 + 0.5,
      a = Math.atan2(v.getX(i), v.getZ(i))
    const r =
      0.47 -
      0.31 * h +
      0.14 * Math.exp(-((h - 0.94) ** 2) * 148) +
      (0.03 + 0.043 * (1 - h)) * Math.sin(a * 18 + 3 * h) +
      0.02 * Math.sin(31 * a)
    v.setXYZ(
      i,
      r * Math.sin(a),
      h * 1.8 + (1 - h) ** 14 * (0.04 + 0.18 * Math.random() ** 5),
      r * Math.cos(a) * 0.78 + 0.09 * h * h
    )
  }
  skirt.computeVertexNormals()
  mesh(body, skirt, cloth, 0, 0, 0)
  ball(body, cloth, 0, 1.77, 0.07, 0.38, 0.16, 0.23)
  ball(head, cloth, 0, 0, -0.05, 0.242, 0.344, 0.24)
  // Project the apparition photograph over a sculpted brow, nose and open jaw.
  const portrait = new T.TextureLoader().load('/manor/widow.jpg')
  portrait.colorSpace = T.SRGBColorSpace
  const skin = mat(0xe6e3e0, portrait)
  skin.emissive.set(0xd0ccd0)
  skin.emissiveMap = portrait
  const mask = new T.SphereGeometry(1, 96, 80),
    u = mask.attributes.uv,
    vertices = mask.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i)
    const bulge = (cx, cy, w, h) => Math.exp(-(((x - cx) / w) ** 2 + ((y - cy) / h) ** 2))
    const relief =
      0.052 * bulge(0, 0.12, 0.166, 0.17) -
      0.018 * bulge(Math.abs(x), 0.35, 0.2, 0.12) -
      0.047 * bulge(0.02, -0.39, 0.26, 0.23)
    vertices.setXYZ(
      i,
      x * 0.182 * (1 + Math.min(0, y) * 0.17),
      y * 0.27,
      z * 0.15 + (z > 0 ? relief : 0)
    )
    u.setXY(i, 0.529 + x * 0.245, 0.655 + y * 0.365)
  }
  mask.computeVertexNormals()
  mesh(head, mask, skin, 0, 0, 0.125)
  for (const k of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const x = k * (0.143 + 0.01 * j)
      limb(
        head,
        cloth,
        [k * 0.122, 0.201, 0.1],
        [x, -0.51 - 0.37 * Math.random(), 0.18 - 0.017 * j],
        0.057,
        0.001
      )
    }
  }
  const arms = [-1, 1].map((k) => {
    const a = new T.Group()
    body.add(a)
    a.position.set(0.294 * k, 1.76, 0.06)
    limb(a, cloth, [0, 0, 0], [0.153 * k, -0.63, -0.086], 0.129, 0.087)
    limb(a, bone, [0.153 * k, -0.62, -0.09], [0.18 * k, -1.09, 0.165], 0.062, 0.028)
    ball(a, bone, 0.18 * k, -1.12, 0.175, 0.058, 0.092, 0.038)
    for (let i = 0; i < 5; i++) {
      const x = 0.18 * k + (i - 2) * 0.027,
        z = 0.19 + 0.034 * Math.cos(i),
        y = -1.31 + 0.027 * Math.abs(i - 2)
      limb(a, bone, [x, -1.16, 0.18], [x * 1.1, y, z], 0.014, 0.009)
      limb(a, black, [x * 1.1, y, z], [x * 1.09, y - 0.059, z + 0.048], 0.011, 0.001)
    }
    return a
  })
  root.visible = false
  return {
    root,
    pose(time, rush) {
      body.position.y = 0.057 + 0.051 * Math.sin(time * 3.2)
      body.rotation.z = 0.042 * Math.sin(time * 4)
      head.rotation.z = 0.32 + 0.19 * Math.sin(time * 1.9)
      head.rotation.x = -0.14 + 0.08 * Math.cos(time * 3)
      arms.forEach(
        (a, i) => (a.rotation.x = (rush ? -1.19 : 0) + 0.24 * Math.sin(time * 5 + i * pi))
      )
    }
  }
}

// A path from a side room always passes its door. Between floors the hunter
// follows the same stair run and side landing as the player.
export function route(a, b, D) {
  const points = []
  const point = (x, y, z) => points.push(new V(x, y, z))
  const row = (z) => -4 + 8 * Math.round((z + 4) / 8)
  if (Math.abs(a.x) > 2.1 && a.x * b.x > 0 && row(a.z) === row(b.z) && a.y === b.y)
    return [b.clone()]
  const land = (p) => p.z <= -D && Math.abs(p.x) < 1.15
  function hall(p) {
    if (land(p)) return
    if (Math.abs(p.x) > 2.1 && p.z > -D) {
      point(Math.sign(p.x) * 3.6, p.y, row(p.z))
      point(0, p.y, row(p.z))
    }
  }
  hall(a)
  const top = (p, up) => {
    const x = p.x < 0 ? -1.8 : 1.8
    const steps = [
      [x, height, -D + 1.25],
      [x, height, -D - 9],
      [0, height, -D - 9],
      [0, height, -D - 8]
    ]
    if (p.z <= -D) steps.shift()
    for (const q of up ? steps : steps.reverse()) point(...q)
  }
  if (land(a) || land(b) || a.y !== b.y) {
    if (!land(a)) a.y > 2 ? top(a, true) : point(0, 0, -D)
    if (!land(b)) b.y > 2 ? top(b, false) : point(0, 0, -D)
  }
  if (Math.abs(b.x) > 2.1 && b.z > -D) {
    point(0, b.y, row(b.z))
    point(3.6 * Math.sign(b.x), b.y, row(b.z))
  }
  point(...b)
  return points
}
export function predator(scene, plan) {
  const { root, pose } = widow(scene)
  let path = [],
    memory = 0,
    rest = 7,
    beat = 0,
    clock = 0,
    patrol = 0,
    zone = null
  const p = root.position
  function banish(seconds) {
    rest = seconds
    memory = 0
    path = []
    root.visible = false
    p.set(0, 0, -plan.depth + 1)
  }
  banish(9)
  return {
    banish,
    root,
    step(dt, t, at, room, game, play, soft) {
      rest -= dt
      if (rest > 0) return ''
      root.visible = true
      const dist = p.distanceTo(at),
        same = Math.abs(at.y - p.y) < 1.2
      const exposed = !game.safe && !game.hidden && game.dead <= 0 && game.phase <= 0
      const line =
        same &&
        ((Math.abs(p.x) < 2.5 && Math.abs(at.x) < 2.5) ||
          (Math.abs(p.z - at.z) < 1.01 && p.x * at.x > 0))
      const detect =
        (line && dist < (game.light ? 14 : game.crouch ? 2.2 : 5)) ||
        dist < game.noise ||
        game.final
      if (exposed && detect) memory = game.final ? 60 : 5
      memory = Math.max(0, memory - dt)
      clock -= dt
      const chase = memory > 0 && exposed
      if (chase && clock <= 0) {
        clock = 0.37
        const key = room?.index ?? (at.z <= -plan.depth ? 'stairs' : 'hall' + at.y)
        if (zone !== key || !path.length) {
          path = route(p, at, plan.depth)
          zone = key
        } else path[path.length - 1] = at.clone()
      } else if (!chase && !path.length) {
        const rooms = plan.rooms.slice().sort((a, b) => (b.visits || 0) - (a.visits || 0))
        const r = rooms[patrol++ % rooms.length]
        path = route(p, new V(r.k * 6, r.floor * height, r.z), plan.depth)
        zone = null
      }
      const target = path[0]
      if (target) {
        const d = target.clone().sub(p),
          step = dt * (chase ? (game.final ? 3.15 : 2.32 + (100 - game.mind) * 0.006) : 1.43)
        if (d.length() <= step) {
          p.copy(target)
          path.shift()
        } else {
          p.addScaledVector(d.normalize(), step)
          root.rotation.y = Math.atan2(d.x, d.z)
        }
      }
      pose(t, chase)
      if (dist < 16 && (beat -= dt) <= 0) {
        beat = chase ? 0.38 : 0.76
        play('slam', 0.27 * (1 - dist / 17), 0.49)
        if (!soft && chase && dist < 6) play('inhale', 0.31, 0.6)
      }
      if (dist < 1.08 && exposed && same) {
        banish(10)
        return 'caught'
      }
      return chase ? 'HUNTED' : dist < 8 ? 'Footsteps nearby' : ''
    }
  }
}
export function crypt() {
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x080f12, 0.053)
  scene.background = new T.Color(0x080908)
  const stone = mat(0x978e81, surface('stone_brick_wall_001', 2, 2)),
    iron = mat(0x493631, surface('weathered_peeling_timber')),
    plastic = mat(0x877e67)
  for (let i = 0; i < 14; i++) box(scene, stone, 0, -0.11 - i * 0.19, -i * 0.39, 4, 0.22, 0.4)
  box(scene, stone, 0, -2.78, -9.65, 5, 0.22, 9)
  for (let j = 0; j < 5; j++) {
    const z = -1 - j * 3
    for (let k of [-1, 1]) {
      box(scene, stone, k * 2.13, 0.2, z, 0.28, 6, 3)
      box(scene, iron, k * 1.86, 0.2, z, 0.18, 6, 0.18)
    }
    box(scene, stone, 0, 3 - Math.min(j, 2) * 1.18, z, 4.25, 0.18, 3)
    box(scene, iron, 0, 2.71 - Math.min(j, 2) * 1.18, z, 4, 0.23, 0.28)
  }
  box(scene, stone, 0, 0, -14, 4, 6, 0.25)
  box(scene, iron, 0, 0.8, 1, 4, 5, 0.25)
  prop(scene, 'table', 0, -2.67, -12.5, 2.62, 0.94, 1.1)
  prop(scene, 'barrel', -1.47, -2.67, -10.8, 0.78, 1.27, 0.78)
  prop(scene, 'crate', 1.32, -2.67, -9, 0.94, 0.94, 0.94)
  box(scene, plastic, 0, -1.23, -12.58, 1.22, 1, 0.83)
  box(scene, plastic, 0, -1.66, -12.04, 1, 0.074, 0.34)
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 4; j++)
      box(scene, iron, i * 0.066 - 0.43, -1.61, -12.15 + j * 0.066, 0.058, 0.023, 0.055)
  const screen = document.createElement('canvas')
  screen.width = 512
  screen.height = 384
  const c = screen.getContext('2d')
  c.fillStyle = '#06211d'
  c.fillRect(0, 0, 512, 384)
  c.font = '34px monospace'
  c.fillStyle = '#78ffb8'
  ;['> git status', '  1 presence left', '', '> THE LAST COMMIT', '  [ E ] connect _'].forEach(
    (s, i) => c.fillText(s, 24, 68 + i * 56)
  )
  box(
    scene,
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(screen) }),
    0,
    -1.18,
    -12.15,
    1,
    0.72,
    0.04
  )
  // Copper service lines and lamps along the stairwell
  for (const k of [-1, 1]) {
    for (let n = 0; n < 3; n++) {
      const x = k * (1.64 - 0.12 * n)
      limb(scene, iron, [x, 1.97, 0.4], [x, -0.62, -6], 0.061, 0.061)
      limb(scene, iron, [x, -0.62, -6], [x, -0.62, -13.9], 0.061, 0.061)
    }
    for (let j = 0; j < 3; j++) {
      const z = -1.4 - j * 4.4,
        y = Math.max(-1.12, 1.32 + 0.46 * z)
      box(scene, iron, k * 1.74, y, z, 0.22, 0.48, 0.22)
      box(scene, new T.MeshBasicMaterial({ color: 0xffce7c }), k * 1.61, y, z, 0.05, 0.28, 0.14)
      const light = new T.PointLight(0xff9a55, 4.1, 5)
      light.position.set(k * 1.39, y, z)
      scene.add(light)
    }
  }
  prop(scene, 'wheelchair', -1.35, -2.66, -7.31, 0.82, 1.15, 1.06, 0.44)
  prop(scene, 'books', -0.96, -1.73, -12.5, 0.48, 0.31, 0.26, -0.24)
  for (let i = 0; i < 8; i++)
    box(scene, iron, 0.514, -1.24 + 0.039 * i, -12.154, 0.116, 0.015, 0.013)
  const glow = new T.PointLight(0x64ffd2, 5, 4)
  glow.position.set(0, -1, -11.7)
  const lamp = new T.PointLight(0xff3219, 10, 9)
  lamp.position.set(0, 1, -4)
  scene.add(glow, lamp, new T.HemisphereLight(0x899db3, 0x34221e, 1.04))
  const guide = new T.PointLight(0xabcbd3, 6, 7)
  guide.position.set(0, 1.26, -1.6)
  scene.add(guide)
  const stalker = widow(scene)
  return {
    scene,
    update(t, left, player, soft) {
      guide.position.copy(player)
      guide.position.z -= 0.25
      lamp.intensity = soft ? 18 : 19 + 4 * Math.sin(t * 12)
      const z = Math.max(-11, 0.4 - (15 - left) * 0.88)
      stalker.root.visible = left < 14
      stalker.root.position.set(0, -Math.min(2.66, -z * 0.49), z)
      stalker.root.rotation.y = pi
      stalker.pose(t, true)
    }
  }
}
