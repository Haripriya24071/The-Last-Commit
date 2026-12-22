export const height = 4.6
export const roles = [
  ['ghost', 'Ghost', 'Logic bugs', 'Phase through doors for 7s and sense a curse. Cannot hide.'],
  ['reaper', 'Reaper', 'Risky code', 'Banish her for 17s. Heavy footsteps carry farther.'],
  [
    'skeleton',
    'Skeleton',
    'Dead and tangled code',
    'Play dead for 6s to lose her. Your bones rattle.'
  ],
  ['witch', 'Witch', 'All findings', 'Reveal a relic for 10s. Your ritual draws her near.']
]
export function makePlan(data, role) {
  const rooms = [],
    overflow = []
  const names = ['Library', 'Wine cellar', 'Chapel', 'Study', 'Attic', 'Guest room']
  const themes = { src: 0, db: 1, auth: 2, tests: 3, utils: 4, '.': 5 }
  const entries = Object.entries(data.rooms).sort(([a], [b]) => (themes[a] ?? 6) - (themes[b] ?? 6))
  for (const [folder, all] of entries) {
    let bugs = all.filter((x) => role === 'witch' || x.role === role)
    const theme = Object.hasOwn(themes, folder) ? themes[folder] : rooms.length % 6
    // A wing overflow room keeps every issue tied to its folder.
    for (let i = 0; i < Math.max(1, bugs.length); i += 5) {
      let items = bugs.slice(i, i + 5)
      const extra = theme === 0 && (i === 5 || i === 10)
      const wing = extra ? (i === 5 ? 3 : 4) : theme
      const group = i === 0 ? rooms : overflow
      group.push({
        folder,
        theme: wing,
        items,
        name: extra
          ? i === 5
            ? 'Reading room'
            : 'Archives'
          : names[theme] + (i ? ' ' + (1 + i / 5) : ''),
        found: 0
      })
    }
  }
  rooms.push(...overflow)
  if (rooms.length === 1) {
    const first = rooms[0]
    if (first.items.length > 1)
      rooms.push({
        ...first,
        name: first.name + ' II',
        items: first.items.splice(Math.ceil(first.items.length / 2))
      })
    else rooms.push({ folder: '.', theme: 3, name: 'Study', found: 0, items: [] })
  }
  const half = Math.ceil(rooms.length / 2),
    depth = 8 * Math.ceil(half / 2)
  rooms.forEach((room, i) => {
    let n = i % half
    Object.assign(room, {
      index: i,
      floor: i < half ? 0 : 1,
      k: n % 2 ? 1 : -1,
      z: -4 - 8 * Math.floor(n / 2)
    })
  })
  return { rooms, depth, total: rooms.reduce((n, r) => n + r.items.length, 0) }
}
export function locate(plan, pos) {
  const floor = pos.y > height / 2 + 1.6 ? 1 : 0
  return plan.rooms.find((r) => r.floor === floor && r.k * pos.x > 3 && Math.abs(pos.z - r.z) < 3)
}
// A continuous ramp follows the visible treads. The upper balcony wraps around the stairwell.
export function walkable(plan, x, z, level, front, phase = false) {
  const a = Math.abs(x),
    s = -z - plan.depth
  if (z > 0.4) {
    if (level !== 0 || z >= 29) return false
    if (z < 2.62) return a < 0.9
    if (z < 3.7) return a < 1.59
    if (Math.abs(z - 14) < 0.7) return a < 2.36
    return a < 3.92
  }
  if (z > -0.4 && level === 0) return front > 0.78 && a < 0.72
  if (s >= 0) {
    if (s > 10.45 || a > 2.56) return false
    if (a < 1.13 && s < 8) return Math.abs(level - (s * height) / 8) < 0.36
    return level > height - 0.36 && (s >= 8 || a > 1.28)
  }
  if (level > 0.4 && level < height - 0.4) return false
  if (level > height - 0.4 && (z > -0.43 || (s > -0.25 && a < 1.28))) return false
  const lane = -z % 8
  if (
    a > 1.55 &&
    a < 3.45 &&
    !(level > 4 && s > -2.2) &&
    ((lane > 0.43 && lane < 2.68) || (lane > 5.32 && lane < 7.58))
  )
    return false
  if (a < 2.38) return true
  let r = plan.rooms.find(
    (q) =>
      q.floor === Math.round(level / height) &&
      q.k * x > 0 &&
      Math.abs(z - q.z) < (a < 3.42 ? 0.73 : 2.38)
  )
  if (!r || a > 10.38 || (!phase && (r.door?.open ?? 0) < 0.72 && a > 2.67 && a < 3.29))
    return false
  const u = (z - r.z) * r.k,
    v = 3 - a
  return !(r.blocks || []).some(
    ([cx, cz, w, d]) => Math.abs(u - cx) < w / 2 + 0.21 && Math.abs(v - cz) < d / 2 + 0.21
  )
}
export function elevation(plan, x, z, level) {
  let s = -z - plan.depth
  if (s >= 0 && s <= 8 && Math.abs(x) < 1.13) return (s * height) / 8
  return level > height / 2 ? height : 0
}
export function waypoint(plan, pos, target, level) {
  if (!target) return
  const r = locate(plan, pos),
    s = -pos.z - plan.depth,
    a = Math.abs(pos.x),
    onSteps = s >= 0 && s < 8 && a < 1.13
  if (r && r !== target) return [r.k * 1.6, r.z, 'Return to the hall']
  if (r === target) return null
  if (onSteps)
    return [
      0,
      -plan.depth - (target.floor ? 9 : -1),
      target.floor ? 'Climb the stairs' : 'Descend the stairs'
    ]
  if (level > 2 && (target.floor === 0 || s > 0)) {
    const side = pos.x >= 0 ? 1 : -1
    if (target.floor === 0) {
      if (s < -2.2) return [side * 1.28, -plan.depth + 1.7, 'Follow the hall to the stairs']
      if (s > 8 && a < 1.1) return [0, -plan.depth - 7, 'Downstairs']
      if (s > 8) return [0, -plan.depth - 9, 'Stair landing']
      return [side * 1.92, -plan.depth - (s < -1.5 ? -1 : 9), 'Follow the balcony']
    }
    if (s > 8 && a < 1.45) return [side * 1.92, -plan.depth - 9, 'Turn onto the balcony']
    return [side * 1.92, -plan.depth + 1.25, 'Upper hall']
  }
  if (target.floor && level < 2) return [0, -plan.depth - (s < -1 ? -0.55 : 2), 'Upstairs']
  if (Math.abs(pos.z - target.z) > 0.6) return [target.k * 1.22, target.z, target.name]
  return [target.k * 4.5, target.z, target.name]
}
