import { hauntRoom } from './haunts'
import { grounds } from './grounds'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const pi = Math.PI,
  rand = Math.random
function paint(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
import { prop, surface } from './models'
import { gallery, landing, roomHistory, strip, flaking } from './estate'
import { height } from './layout'
const grain = surface('wood_table_worn'),
  masonry = surface('stone_brick_wall_001', 2, 2),
  planks = surface('wood_floor_deck'),
  slate = surface('grey_roof_tiles', 3, 2),
  path = surface('mossy_cobblestone', 1, 10),
  earth = surface('forest_ground_04', 20, 14)
const glass = new T.TextureLoader().load(
  '/manor/forest.jpg',
  (t) => (t.colorSpace = T.SRGBColorSpace)
)
glass.repeat.set(0.165, 0.39)
glass.offset.set(0.43, 0.28)
const mirrorFace = new T.TextureLoader().load('/manor/widow.jpg')
mirrorFace.colorSpace = T.SRGBColorSpace
const paper = surface('decrepit_wallpaper'),
  plaster = surface('damaged_plaster'),
  parquet = surface('old_wooden_floor_01', 2, 3)
const halo = paint(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.15, '#ffb55375')
  g.addColorStop(1, '#e3390000')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const wood = 0x553427,
  gold = 0xb98a46,
  black = 0x181517,
  red = 0x771927,
  ivory = 0xeee0c5
export function manor(scene) {
  let parent = scene,
    doors = [],
    outdoor = group(0, 0, 0),
    batches = new Map(),
    flames = []
  function group(x, y, z, r = 0) {
    let g = new T.Group()
    parent.add(g)
    g.position.set(x, y, z)
    g.rotation.y = r
    return g
  }
  function shape(geo, col, x, y, z, tex, lit = false) {
    let key = col + '-' + tex?.id + lit
    if (!batches.has(key))
      batches.set(
        key,
        new (lit ? T.MeshBasicMaterial : T.MeshStandardMaterial)({
          color: col,
          map: tex || null,
          ...(lit ? {} : { normalMap: tex?.userData.normal || null, roughness: 0.79 })
        })
      )
    let m = new T.Mesh(geo, batches.get(key))
    m.receiveShadow = !lit
    m.castShadow = !lit
    parent.add(m)
    m.position.set(x, y, z)
    return m
  }
  const box = (x, y, z, w, h, d, col = wood, t, l) =>
    shape(new T.BoxGeometry(w, h, d), col, x, y, z, t, l)
  const orb = (x, y, z, w, h, d, col, l) => {
    let m = shape(new T.SphereGeometry(1, 14, 12), col, x, y, z, null, l)
    m.scale.set(w, h, d)
    return m
  }
  const tube = (x, y, z, r, h, col, b = r) =>
    shape(new T.CylinderGeometry(r, b, h, 16), col, x, y, z)
  function label(s, x, y, z, w) {
    let tex = paint(768, 128, (c) => {
      c.fillStyle = '#1e1312'
      c.fillRect(0, 0, 768, 128)
      c.strokeStyle = '#b48347'
      c.lineWidth = 5
      c.strokeRect(8, 8, 752, 112)
      c.fillStyle = '#ffdda0'
      c.textAlign = 'center'
      c.font = '68px Georgia'
      c.fillText(s, 384, 88, 710)
    })
    box(x, y, z, w, w / 6, 0.04, 0xffffff, tex, true)
  }
  function glow(x, y, z, size) {
    let s = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false
      })
    )
    s.raycast = () => {}
    s.position.set(x, y, z)
    s.scale.setScalar(size)
    parent.add(s)
    flames.push(s)
  }
  function candle(x, y, z, h = 0.32) {
    tube(x, y + 0.025, z, 0.09, 0.05, gold)
    tube(x, y + h / 2, z, 0.046, h, ivory)
    orb(x, y + h + 0.06, z, 0.028, 0.083, 0.028, 0xffedac, true)
    glow(x, y + h + 0.06, z, 0.85)
  }
  function shade(x, z, size) {
    const texture = paint(64, 64, (c) => {
      let g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, '#000f')
      g.addColorStop(1, '#0000')
      c.fillStyle = g
      c.fillRect(0, 0, 64, 64)
    })
    const m = shape(new T.PlaneGeometry(size, size), 0xffffff, x, 0.024, z, texture, true)
    m.rotation.x = -pi / 2
    m.material.transparent = true
    m.material.depthWrite = false
  }
  function pumpkin(x, z, s) {
    shade(x, z, 1.6 * s)
    const save = parent
    parent = group(x, 0.34 * s, z)
    parent.scale.setScalar(s)
    for (let i = 0; i < 10; i++)
      orb(0.21 * Math.sin(i * 0.628), 0, 0.21 * Math.cos(i * 0.628), 0.21, 0.34, 0.21, 0xd05311)
    tube(0, 0.37, 0, 0.045, 0.18, wood, 0.08).rotation.z = 0.3
    for (let j of [-1, 1])
      box(j * 0.14, 0.07, 0.398, 0.14, 0.065, 0.03, 0xffb52c, null, true).rotation.z = j * 0.45
    for (let j = -3; j <= 3; j++)
      box(
        j * 0.056,
        -0.12 + 0.008 * j * j,
        0.399 - 0.006 * j * j,
        0.054,
        j % 2 ? 0.041 : 0.08,
        0.03,
        0xffaf23,
        null,
        true
      )
    glow(0, 0, 0.45, 0.8)
    parent = save
  }
  function wall(x, z, r, width, door = false) {
    const save = parent
    parent = group(x, 0, z, r)
    for (let i = 0.5; i < width; i++) {
      let u = i - width / 2
      if (door && Math.abs(u) < 1) continue
      const w = box(u, 2.25, 0, 1, 4.5, 0.12, 0x978773, rand() < 0.18 ? plaster : paper)
      const uv = w.geometry.attributes.uv
      for (let j = 0; j < uv.count; j++) uv.setX(j, (uv.getX(j) + Math.floor(i)) / 3.2)
      box(u, 0.68, 0.085, 1, 1.36, 0.11, wood, grain)
      box(u, 0.65, 0.15, 0.82, 1.02, 0.05, 0x835641, grain)
      for (let y of [0.11, 1.31, 4.27]) box(u, y, 0.15, 1, 0.12, 0.2, wood)
      box(u - 0.48, 2.24, 0.12, 0.04, 4.48, 0.12, 0x866548, flaking)
    }
    if (door) {
      for (let k of [-1, 1]) {
        box(k * 1.08, 1.6, 0, 0.22, 3.2, 0.48, wood)
        box(k * 1.01, 1.6, 0.25, 0.034, 3.2, 0.04, gold)
      }
      box(0, 3.85, 0, 2.45, 1.3, 0.38, wood, grain)
      box(0, 3.18, 0, 2.6, 0.16, 0.6, gold)
    }
    parent = save
  }
  function floor(z, len) {
    box(0, -0.06, z - len / 2, 6, 0.12, len, 0x886b52, parquet)
    box(0, 4.55, z - len / 2, 6, 0.1, len, 0x6f6255, plaster)
    for (let k of [-1, 1]) {
      box(k * 2.78, 4.24, z - len / 2, 0.31, 0.15, len, 0x6e4830, grain)
      box(k * 2.58, 4.39, z - len / 2, 0.16, 0.16, len, 0x856344, grain)
      box(k * 1.93, 4.47, z - len / 2, 0.09, 0.1, len, wood)
    }
    box(0, 0.007, z - len / 2, 2.3, 0.014, len, 0xb29b8d, strip)
  }
  // Batch the stationary architecture once, retaining hinged doors and props separately.
  function bake(root) {
    const sets = new Map(),
      meshes = []
    root.updateWorldMatrix(true, true)
    const inv = root.matrixWorld.clone().invert()
    root.traverse((m) => {
      if (m.isMesh && !m.userData.exclude) meshes.push(m)
    })
    for (const m of meshes) {
      let k = m.material.id
      if (!sets.has(k)) sets.set(k, [m.material, []])
      sets
        .get(k)[1]
        .push(m.geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld)))
      m.removeFromParent()
    }
    for (let [mat, list] of sets.values()) {
      let mesh = new T.Mesh(mergeGeometries(list), mat)
      mesh.castShadow = mesh.receiveShadow = !mat.isMeshBasicMaterial
      root.add(mesh)
    }
  }
  function hinge(x, y, z, angle, room) {
    const save = parent,
      g = group(x, y, z, angle)
    const door = { g, room, open: 0, leaves: [], pos: g.localToWorld(new T.Vector3()) }
    for (let k of [-1, 1]) {
      parent = g
      let leaf = group(k, 0, 0)
      parent = leaf
      box(-0.5 * k, 1.56, 0, 0.995, 3.12, 0.115, 0x73452e, grain)
      for (let a of [-1, 1]) {
        for (let h of [0.76, 2.25]) {
          box(-0.5 * k, h, a * 0.07, 0.8, 1.32, 0.07, 0x966541, flaking)
          box(-0.5 * k, h, a * 0.11, 0.75, 1.27, 0.065, 0x482316, grain)
          box(-0.5 * k, h, a * 0.154, 0.61, 1.1, 0.05, 0x906b54, flaking)
        }
        box(-0.855 * k, 1.4, a * 0.14, 0.1, 0.33, 0.055, gold)
        orb(-0.855 * k, 1.4, a * 0.22, 0.066, 0.066, 0.074, gold)
      }
      bake(leaf)
      door.leaves.push(leaf)
    }
    parent = save
    doors.push(door)
    return door
  }
  const entrance = hinge(0, 0, 0, 0)
  parent = outdoor
  const exterior = grounds(outdoor, {
    box,
    tube,
    orb,
    shape,
    glow,
    bake,
    paint,
    slate,
    earth,
    path,
    grain,
    flaking
  })
  const exteriorReady = exterior.ready
  parent = scene
  const wings = [],
    targets = []
  let stairPhoto,
    dragAt = null,
    tiltAt = null
  const built = new Set()
  function extendHall(plan, pos) {
    const center = Math.floor(-pos.z / 8)
    for (let f of [0, 1])
      for (let n = Math.max(0, center - 3); n < Math.min(plan.depth / 8, center + 4); n++) {
        const key = f + '-' + n
        if (built.has(key)) continue
        built.add(key)
        let hall = group(0, f * height, -n * 8)
        parent = hall
        floor(0, 8)
        if (!n && f) wall(0, 0, pi, 6)
        if (!n && !f) wall(0, 0, pi, 6, true)
        for (let k of [-1, 1]) {
          const room = plan.rooms.find((r) => r.floor === f && r.z === -8 * n - 4 && r.k === k)
          wall(k * 3, -4, (-k * pi) / 2, 8, !!room)
          if (room) {
            let save = parent
            parent = group(k * 3, 0, -4, (-k * pi) / 2)
            label(room.name.toUpperCase(), 0, 3.67, 0.26, 2.15)

            parent = save
          }
          for (let z of [-0.4, -7.6]) {
            box(k * 2.73, 2.1, z, 0.36, 4.2, 0.43, wood, grain)
            box(k * 2.29, 3.78, z, 1.57, 0.21, 0.28, wood).rotation.z = k * 0.76
            box(k * 2.46, 1.57, z, 0.52, 0.11, 0.28, gold)
            candle(k * 2.31, 1.62, z)
          }
        }
        box(0, 4.26, -0.43, 6, 0.27, 0.28, wood)
        for (let j = 0; j < 7; j++)
          glow(0.57 * Math.sin(j * 0.898), 3.45, -4 + 0.57 * Math.cos(j * 0.898), 0.88)
        bake(hall)
        gallery(hall, n, f, plan.rooms, plan.depth)
        const suspension = group(0, 4.48, -4)
        prop(suspension, 'crystal', 0, -1.74, 0, 1.62, 1.74, 1.62)
        hall.userData.suspension = suspension
        wings.push(hall)
        parent = scene
        for (let k of [-1, 1]) {
          const r = plan.rooms.find((r) => r.floor === f && r.z === -8 * n - 4 && r.k === k)
          if (r) {
            r.door = hinge(3 * r.k, height * r.floor, r.z, (-r.k * pi) / 2, r)
            r.blocks = []
          }
        }
      }
  }
  function construct(plan) {
    const D = plan.depth
    extendHall(plan, { z: 0 })
    const stair = group(0, 0, -D)
    parent = stair
    box(0, -0.08, -5.5, 6, 0.16, 11, wood, planks)
    for (let k of [-1, 1]) {
      for (let f of [0, 1]) {
        let save = parent
        parent = group(0, f * height, 0)
        wall(3 * k, -5.5, (-k * pi) / 2, 11)
        if (k === 1) wall(0, -11, 0, 6)
        parent = save
      }
      box(2.05 * k, height - 0.1, -4.03, 1.93, 0.2, 8.16, wood, planks)
      for (let j = 0; j < 29; j++) {
        const z = -0.13 - j * 0.275
        tube(1.17 * k, height + 0.5, z, 0.032, 0.99, wood, 0.04)
        tube(1.17 * k, height + 0.28, z, 0.036, 0.22, gold, 0.061)
        if (!(j % 7)) box(1.17 * k, height + 0.49, z, 0.105, 1.12, 0.105, wood, grain)
      }
      box(1.17 * k, height + 0.98, -4, 0.13, 0.1, 8, 0x8d5d36, grain)
      box(0.65 * k, height + 0.48, 0, 1.3, 1, 0.08, wood)
      box(k * 1.12, height / 2 + 0.94, -4, 0.13, 0.14, 9.23, 0x795438, grain).rotation.x =
        Math.atan2(height, 8)
      for (let j = 0; j < 24; j++) {
        const y = (height * (j + 1)) / 24,
          z = -(j + 0.5) / 3
        tube(k * 1.1, y + 0.41, z, 0.043, 0.92, wood)
        tube(k * 1.1, y + 0.16, z, 0.037, 0.21, gold, 0.068)
        tube(k * 1.1, y + 0.67, z, 0.064, 0.17, wood, 0.037)
        if (k === 1) {
          box(0, y - 0.135, z, 2.22, 0.27, 0.345, 0x754b3a, grain)
          box(0, y + 0.006, z, 1.56, 0.01, 0.335, 0x9e6f71, strip)
          box(0, y - 0.01, z + 0.162, 2.2, 0.03, 0.023, gold)
        }
      }
      for (let z of [-0.5, -7.45, -10]) candle(1.72 * k, height + 0.02, z, 0.68)
    }
    box(0, height - 0.12, -9.5, 6, 0.24, 3, wood, planks)
    box(0, 9.22, -5.5, 6, 0.12, 11, wood, grain)
    label('T H E   B L A C K T H O R N S    ·    1 8 9 3', 0, 4.99, -10.56, 2.37)
    bake(stair)
    stairPhoto = landing(stair)
    const soul = new T.TextureLoader().load('/manor/souls.jpg')
    soul.colorSpace = T.SRGBColorSpace
    soul.repeat.set(0.247, 0.98)
    const canvas = new T.Mesh(
      new T.PlaneGeometry(1.85, 2.72),
      new T.MeshBasicMaterial({ map: soul, transparent: true, opacity: 0, depthWrite: false })
    )
    canvas.position.z = 0.084
    stairPhoto.add(canvas)
    stairPhoto.userData.curse = canvas.material
    const hatch = group(0, 0.022, 1.55)
    parent = hatch
    box(0, 0, 0, 1.85, 0.035, 2.32, wood, flaking)
    for (const k of [-1, 1]) {
      box(k * 0.83, 0.023, 0, 0.08, 0.03, 2.32, black)
      box(0, 0.023, k * 0.9, 1.85, 0.04, 0.093, black)
      box(k * 0.91, 0.047, 0, 0.034, 0.024, 2.3, 0xf1491a, null, true)
    }
    tube(0, 0.041, 0.52, 0.117, 0.065, gold)
    label('B A S E M E N T', 0, 0.079, 0, 1.28)
    hatch.children.at(-1).rotation.x = -pi / 2
    hatch.visible = false
    stairPhoto.userData.hatch = hatch
    parent = scene
  }
  const names = {
    shelf: ['Bookcase', 'An empty bookcase waits for its missing volumes.'],
    vase: ['Porcelain vase', 'A hollow throat that once held flowers.'],
    clock: ['Mantel clock', 'Two hands walk in circles on the desk.'],
    chair: ['Rocking chair', 'It moves back and forth, yet goes nowhere.'],
    lamp: ['Oil lamp', 'I drink oil to keep the dark away.'],
    scope: ['Microscope', 'A glass eye makes small things enormous.'],
    angel: ['Stone angel', 'Wings of stone cannot fly.'],
    case: ['Suitcase', 'A traveller left me packed and never returned.'],
    tall: ['Grandfather clock', 'The tallest voice in the room strikes twelve.'],
    mirror: ['Gilded mirror', 'My golden frame holds a face that is yours.'],
    books: ['Encyclopedias', 'Look for the matching volumes on the desk.'],
    barrel: ['Wine barrel', 'Iron hoops bind my wooden belly.'],
    bottles: ['Wine bottles', 'Several glass necks share a vintage.'],
    ladder: ['Ladder', 'A row of rungs leads to the ceiling.'],
    bed: ['Daybed', 'Where the weary lie down before dark.'],
    drawer: ['Chest of drawers', 'Pull my handles to unfold my secrets.'],
    brass: ['Candlesticks', 'Brass fingers hold the wax.'],
    crate: ['Wooden crate', 'A square wooden prison made for freight.'],
    basket: ['Wicker basket', 'Woven reeds hold a secret.'],
    lantern: ['Wooden lantern', 'A small house of glass with a handle.'],
    seat: ['Painted chair', 'Four legs and a back, waiting at the desk.']
  }
  const sets = [
    ['shelf', 'ladder', 'chair', 'tall', 'books', 'lamp', 'vase'],
    ['barrel', 'crate', 'drawer', 'ladder', 'bottles', 'lantern', 'basket'],
    ['angel', 'mirror', 'tall', 'chair', 'brass', 'vase', 'books'],
    ['tall', 'drawer', 'shelf', 'chair', 'scope', 'clock', 'lamp'],
    ['ladder', 'crate', 'chair', 'mirror', 'case', 'lantern', 'basket'],
    ['bed', 'mirror', 'drawer', 'chair', 'clock', 'lamp', 'vase']
  ]
  const sizes = {
    shelf: [1.94, 2.77, 0.55],
    ladder: [0.68, 3, 0.48],
    chair: [0.96, 1.28, 1.13],
    tall: [0.71, 2.6, 0.48],
    barrel: [0.91, 1.21, 0.91],
    crate: [1, 1, 1],
    drawer: [1.38, 1.22, 0.64],
    angel: [1, 2.37, 0.88],
    mirror: [1.1, 1.68, 0.17],
    bed: [2.51, 1.35, 1.28],
    books: [0.59, 0.39, 0.28],
    lamp: [0.24, 0.48, 0.24],
    vase: [0.3, 0.43, 0.3],
    bottles: [0.6, 0.44, 0.28],
    lantern: [0.29, 0.5, 0.29],
    basket: [0.46, 0.34, 0.32],
    brass: [0.55, 0.54, 0.29],
    scope: [0.39, 0.52, 0.34],
    clock: [0.44, 0.43, 0.21],
    case: [0.66, 0.32, 0.4]
  }
  function furnish(room) {
    const { k, z, floor: f, theme } = room
    const g = group(k * 3, f * height, z, (-k * pi) / 2)
    parent = g
    room.g = g
    floor(0, 8)
    wall(0, -8, 0, 6)
    wall(-3, -4, pi / 2, 8)
    wall(3, -4, -pi / 2, 8)
    wall(0, 0, pi, 6, true)
    box(0, 2.59, -7.78, 2.64, 3.44, 0.17, black)
    box(0, 2.57, -7.66, 2.41, 3.06, 0.035, 0x7492a9, glass, true)
    for (const side of [-1, 1]) {
      box(side * 0.8, 2.57, -7.6, 0.04, 3.06, 0.06, black)
      box(0, 2.57 + side * 0.99, -7.6, 2.41, 0.047, 0.06, black)
      box(side * 0.41, 3.7, -7.6, 0.042, 1.05, 0.057, black).rotation.z = side * 0.94
      if (theme === 1) {
        box(side * 2.84, 2.17, -4, 0.12, 4.32, 7.86, 0x8a8574, masonry)
        box(side * 2.05, 2.2, -7.57, 1.63, 4.41, 0.28, 0x837a69, masonry)
        for (let j = 0; j < 4; j++) {
          const z = -1.05 - j * 1.99
          box(side * 2.72, 1.63, z, 0.23, 3.26, 0.31, 0x978b7c, masonry)
          for (let n = 0; n < 9; n++) {
            const a = ((n + 0.5) * pi) / 18
            const voussoir = box(
              side * 2.78 * Math.cos(a),
              3.2 + 1.12 * Math.sin(a),
              z,
              0.18,
              0.51,
              0.33,
              0x887e71,
              masonry
            )
            voussoir.rotation.z = side * Math.atan2(2.78 * Math.sin(a), 1.12 * Math.cos(a))
          }
        }
      } else if (theme === 4) {
        box(side * 1.5, 3.78, -4, 3.48, 0.095, 7.95, 0x695846, planks).rotation.z = -side * 0.43
        box(side * 2.06, 2.19, -7.48, 1.67, 4.38, 0.19, 0x695b50, flaking)
      }
    }
    box(0, 1.01, -7.55, 2.7, 0.16, 0.3, wood, grain)
    for (let s of [-1, 1]) {
      candle(s * 1.22, 0.92, -6.55, 0.39)
      shade(s * 2, -2, 2.5)
      shade(s * 2, -5, 2.7)
      if (theme === 4 && s === 1) pumpkin(s * 1.92, -6.91, 0.64)
      if (theme === 4)
        for (let i = 0; i < 4; i++)
          box(s * 1.5, 3.6, -1 - i * 2, 3.55, 0.28, 0.31, wood).rotation.z = -s * 0.43
    }
    shade(0, -6.59, 3.5)
    const ids = sets[theme]
    if (theme === 1)
      for (let s of [-1, 1]) {
        for (let j = 0; j < 7; j++)
          box(s * 2.74, 1.4, -3.16 + j * 0.12, 0.32, 2.8, 0.102, wood, grain)
        box(s * 2.74, 2.87, -2.8, 0.64, 0.13, 1.1, wood)
      }
    if (theme === 2)
      for (let s of [-1, 1]) {
        for (let j = 0; j < 7; j++) candle(s * 1.9, 0.02, -3 + j * 0.13, 0.18 + rand() * 0.62)
      }
    if (theme === 5) {
      box(-2.68, 1.4, -1.78, 0.24, 2.84, 2.66, red)
      for (let z = -2.98; z < -0.5; z += 0.29) tube(-2.53, 1.39, z, 0.082, 2.76, 0x481125)
    }
    // Hand-bound volumes fill the library walls around its searchable shelving.
    if (theme === 0 || theme === 3) {
      for (let s of [-1, 1]) {
        let Z = s < 0 ? -4.47 : -2.12
        if (theme === 3 && s === 1) continue
        for (let j = 0; j < 7; j++) {
          box(s * 2.6, 0.19 + j * 0.49, Z, 0.55, 0.06, 2.02, wood, grain)
          for (let b = 0; b < 15; b++) {
            let h = 0.24 + rand() * 0.21
            box(
              s * 2.58,
              0.22 + j * 0.49 + h / 2,
              Z - 0.91 + b * 0.129,
              0.35,
              h,
              0.12,
              [red, 0x21382c, 0x644333, 0x342d48][b % 4]
            )
            box(s * 2.4, 0.29 + j * 0.49, Z - 0.91 + b * 0.129, 0.012, 0.014, 0.113, gold)
          }
        }
      }
    }
    // A louvered wardrobe against the wall on the latch side.
    for (let k of [-1, 1]) {
      box(1.9 + k * 0.595, 1.28, -0.53, 0.087, 2.56, 0.78, wood, grain)
      box(1.9 + k * 0.304, 1.27, -0.91, 0.596, 2.34, 0.069, wood, grain)
      box(1.9 + k * 0.304, 1.27, -0.954, 0.48, 2.09, 0.027, 0x36231d, flaking)
      for (let i = 0; i < 12; i++)
        box(1.9 + k * 0.304, 1.23 + 0.073 * i, -0.98, 0.45, 0.036, 0.04, wood, grain)
      orb(1.9 + k * 0.072, 1.06, -1, 0.038, 0.038, 0.047, gold)
    }
    for (let y of [0.09, 2.5]) box(1.9, y, -0.55, 1.37, 0.16, 0.91, wood, grain)
    room.blocks.push([1.9, -0.54, 1.24, 0.88])
    bake(g)
    roomHistory(room)
    prop(g, 'table', 0, 0, -6.54, 2.91, 0.92, 1.09)
    room.blocks.push([0, -6.54, 2.91, 1.09])
    room.seat = prop(g, 'seat', 0.89, 0, -5.55, 0.64, 1.06, 0.58, pi - 0.26)
    room.blocks.push([0.89, -5.55, 0.64, 0.58])
    room.targets = []
    ids.forEach((id, i) => {
      let [w, h, d] = sizes[id],
        side = i % 2 ? 1 : -1,
        desk = i >= 4
      let x = desk ? (i - 5) * 0.8 : side * (2.58 - d / 2),
        y = desk ? 0.92 : id === 'mirror' ? 1 : 0,
        depth = desk ? -6.39 : i < 2 ? -1.87 : -4.62
      let item = prop(
        g,
        id,
        x,
        y,
        depth,
        w,
        h,
        d,
        (desk ? (i - 5) * -0.2 : (-side * pi) / 2) + (id === 'tall' ? pi : 0)
      )
      if (!desk) room.blocks.push([x, depth, d, w])
      let t = {
        room,
        item,
        id,
        name: names[id][0],
        hint: names[id][1],
        pos: g.localToWorld(new T.Vector3(x, y + h * 0.52, depth))
      }
      // A single hit volume lets the player select narrow handles and open frames.
      const hit = new T.Mesh(
        new T.BoxGeometry(desk ? w : d, h, desk ? d : w),
        new T.MeshBasicMaterial({ visible: false })
      )
      hit.position.set(x, y + h * 0.5, depth)
      hit.userData.target = t
      g.add(hit)
      room.targets.push(t)
      targets.push(t)
      item.traverse((m) => {
        if (m.isMesh) m.userData.target = t
      })
    })
    room.ink = shape(new T.PlaneGeometry(5.42, 7.66), 0x0d100f, 0, 0.07, -4)
    room.ink.rotation.x = -pi / 2
    room.ink.material = new T.MeshStandardMaterial({
      color: 0x100911,
      roughness: 0.13,
      metalness: 0.32,
      transparent: true,
      opacity: 0.83
    })
    room.falseExit = shape(new T.PlaneGeometry(1.92, 3.04), 0xc1ced9, 0, 1.55, -0.33, glass, true)
    for (const o of [room.ink, room.falseExit]) {
      o.visible = false
      o.raycast = () => {}
      o.castShadow = false
    }
    const mirror = room.targets.find((t) => t.id === 'mirror')
    if (mirror) {
      const o = (room.mirror = shape(
        new T.CircleGeometry(0.394, 40),
        0xa99e98,
        2.365,
        1.88,
        mirror.item.position.z,
        mirrorFace,
        true
      ))
      o.scale.y = 1.57
      o.rotation.y = -pi / 2
      o.visible = false
      o.raycast = () => {}
    }
    room.haunt = hauntRoom(room)
    let shuffled = room.targets.slice()
    for (let b of room.items) {
      const t = shuffled.splice(Math.floor(rand() * shuffled.length), 1)[0]
      t.bug = b
    }
    parent = scene
  }
  return {
    outdoor,
    weather: exterior.weather,
    exteriorReady,
    construct,
    doors,
    entrance,
    targets,
    flames,
    curse(index, fraction, lockdown) {
      const m = stairPhoto.userData.curse
      m.map.offset.x = 0.25 * index
      m.opacity = Math.max(0, fraction - 0.22)
      stairPhoto.userData.hatch.visible = lockdown
    },
    disturb(pos, plan, now, soft, noise) {
      if (soft || !plan) return
      for (let hall of wings) {
        if (!hall.visible) continue
        const { suspension, body } = hall.userData
        suspension.rotation.z = 0.035 * Math.sin(1.93 * now + hall.position.z)
        if (!body) continue
        if (dragAt === null && pos.z < -2.65) {
          dragAt = now
          noise('choke', 0.37, 0.61)
        }
        if (dragAt !== null) {
          const t = T.MathUtils.smoothstep(now - dragAt, 0, 0.71)
          body.position.x = 1.28 + 3.1 * t
          body.position.z = -2.38 - 1.6 * Math.min(1, t * 2.5)
          body.rotation.y = pi + 0.24 + t * 1.27
          body.visible = t < 0.9
        }
      }
      if (-pos.z - plan.depth > 4.35 && tiltAt === null) {
        tiltAt = now
        noise('slam', 0.4, 1.2)
      }
      if (tiltAt !== null) {
        const t = now - tiltAt
        stairPhoto.rotation.z = -0.072 * (1 - Math.cos(t * 14) * Math.exp(-t * 3))
      }
    },
    update(plan, pos, level) {
      outdoor.visible = pos.z > -3 && level < 1
      if (!plan) return
      extendHall(plan, pos)
      for (let hall of wings)
        hall.visible =
          (pos.z < -plan.depth + 1 || Math.abs(hall.position.y - level) < 3.6) &&
          Math.abs(hall.position.z - 4 - pos.z) < 22
      for (const r of plan.rooms) {
        if (!r.door) continue
        const visible =
          Math.abs(r.floor * height - level) < 2.7 && Math.abs(r.z - pos.z) < 8 && pos.z < 1.7
        r.door.g.visible =
          (pos.z < -plan.depth + 1 || Math.abs(r.floor * height - level) < 3.1) &&
          Math.abs(r.z - pos.z) < 22
        if (visible && !r.g) furnish(r)
        if (r.g) r.g.visible = visible && (r.door.open > 0 || pos.x * r.k > 2.45)
      }
    }
  }
}
