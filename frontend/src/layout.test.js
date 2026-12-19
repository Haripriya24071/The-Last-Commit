import { describe, test, expect } from 'vitest'
import sample from './house.json'
import { height, roles, makePlan, walkable, elevation, locate, waypoint } from './layout'

describe('Blackthorn Manor', () => {
  for (const [id] of roles) {
    test(id + ' keeps every folder and only the matching findings', () => {
      const plan = makePlan(sample, id)
      const expected = Object.values(sample.rooms)
        .flat()
        .filter((b) => id === 'witch' || b.role === id)
      expect(plan.total).toBe(expected.length)
      expect(new Set(plan.rooms.map((r) => r.folder))).toEqual(new Set(Object.keys(sample.rooms)))
      expect(plan.rooms.every((r) => r.items.length <= 5)).toBe(true)
      expect(new Set(plan.rooms.map((r) => r.floor))).toEqual(new Set([0, 1]))
    })
  }
  test('the threshold is blocked while the doors are closed', () => {
    let p = makePlan(sample, 'witch')
    expect(walkable(p, 0, 0.1, 0, 0)).toBe(false)
    expect(walkable(p, 0, 0.1, 0, 1)).toBe(true)
    expect(walkable(p, 3, -4, 0, 1)).toBe(false)
  })
  test('the path passes between the fence posts and up through the stone arch', () => {
    const p = makePlan(sample, 'witch')
    for (const side of [-1, 1]) {
      expect(walkable(p, 3.1 * side, 14, 0, 0)).toBe(false)
      expect(walkable(p, 2 * side, 14, 0, 0)).toBe(true)
      expect(walkable(p, 1.3 * side, 3, 0, 0)).toBe(true)
      expect(walkable(p, 1.3 * side, 2, 0, 1)).toBe(false)
      expect(walkable(p, 0.5 * side, 2, 0, 0)).toBe(true)
    }
  })
  test('walk from the forest to both floors, enter each room and return', () => {
    const p = makePlan(sample, 'witch')
    let x = 0,
      z = 28,
      level = 0
    function walk(X, Z) {
      const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.14)
      for (let i = n; i > 0; i--) {
        x += (X - x) / i
        z += (Z - z) / i
        expect(walkable(p, x, z, level, 1), 'blocked at ' + [x, z, level]).toBe(true)
        const next = elevation(p, x, z, level)
        expect(Math.abs(next - level)).toBeLessThan(0.1)
        level = next
      }
    }
    function visit(floor) {
      for (const r of p.rooms.filter((r) => r.floor === floor)) {
        r.door = { open: 1 }
        walk(0, r.z)
        walk(5 * r.k, r.z)
        expect(locate(p, { x, y: level + 1.62, z })).toBe(r)
        walk(0, r.z)
      }
    }
    visit(0)
    walk(0, -p.depth - 9)
    expect(level).toBe(height)
    walk(2, z)
    walk(2, -p.depth + 1)
    walk(0, z)
    visit(1)
    walk(2, -p.depth + 1)
    walk(2, -p.depth - 9)
    walk(0, z)
    walk(0, 15)
    expect(level).toBe(0)
  })
  test('directions lead upstairs and keep the player off the railings', () => {
    const plan = makePlan(sample, 'witch'),
      target = plan.rooms.at(-1)
    expect(waypoint(plan, { x: 0, y: 1.62, z: -1 }, target, 0)[2]).toBe('Upstairs')
    expect(walkable(plan, 0, -plan.depth + 0.1, height, 1)).toBe(false)
    expect(walkable(plan, 2, -plan.depth - 3, 0, 1)).toBe(false)
  })
})
