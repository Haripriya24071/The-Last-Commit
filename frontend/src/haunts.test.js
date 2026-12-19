import { test, expect, vi, afterAll, beforeAll } from 'vitest'
import * as T from 'three'
import { height, makePlan } from './layout'
import sample from './house.json'

// Run the real room builders in Node. Only the asset loaders, scenery outside the
// house and the browser canvas are replaced.
vi.mock('./grounds', () => ({ grounds: () => ({}) }))
vi.mock('./models', () => ({
  surface: () => new T.Texture(),
  prop(host, id, x, y, z) {
    const obj = new T.Group()
    obj.position.set(x, y, z)
    host.add(obj)
    return obj
  }
}))
const plan = makePlan(sample, 'witch')
beforeAll(async () => {
  const context = new Proxy({}, { get: () => () => context })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  vi.spyOn(T.TextureLoader.prototype, 'load').mockImplementation(() => new T.Texture())
  const { manor } = await import('./manor')
  const house = manor(new T.Scene())
  house.construct(plan)
  for (const r of plan.rooms)
    house.update(plan, new T.Vector3(r.k * 5, height * r.floor + 1.62, r.z), height * r.floor)
})
afterAll(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
for (const r of plan.rooms) {
  test(r.name + ' waits for entry and plays a single room sound in full scares', () => {
    const play = vi.fn()
    function advance(depth, soft, active = false) {
      for (let frame = 0; frame < 60; frame++)
        r.haunt({
          dt: 0.05,
          time: frame * 0.05,
          depth,
          soft,
          dread: { active, play },
          moon: new T.PointLight(),
          lamps: [new T.PointLight()],
          beam: { intensity: 1 },
          torch: { intensity: 1 }
        })
    }
    advance(0, false)
    advance(2, true)
    advance(2, false, true)
    expect(play).not.toHaveBeenCalled()
    advance(2, false)
    expect(play).toHaveBeenCalledTimes(1)
    expect(play.mock.calls[0][0]).toBe(
      ['volumes', 'pounding', 'knell', 'ticks', 'rattle', 'choke', 'slam', 'paper'][r.index]
    )
    advance(0, false)
    advance(2, false)
    expect(play).toHaveBeenCalledTimes(1)
    expect(r.targets).toHaveLength(7)
  })
}
