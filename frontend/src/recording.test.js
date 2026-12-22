import { test, expect, vi, afterEach } from 'vitest'
import { gate } from './gate'
import { recording } from './recording'
afterEach(() => vi.unstubAllGlobals())
test('each recording must finish and be answered before the repository can open', () => {
  const clips = [],
    start = vi.fn(),
    buttons = new Map()
  vi.stubGlobal(
    'Audio',
    class {
      constructor() {
        clips.push(this)
      }
      play() {
        return Promise.resolve()
      }
    }
  )
  vi.stubGlobal('document', { addEventListener() {}, removeEventListener() {} })
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  recording({
    menu: { style: { setProperty() {} }, querySelector: () => ({}) },
    show() {
      buttons.clear()
    },
    put: () => ({
      style: {},
      setAttribute() {},
      replaceChildren() {
        buttons.clear()
      }
    }),
    button(label, fn) {
      buttons.set(label, fn)
      return {}
    },
    audioOn() {},
    muted: () => false,
    options() {},
    sound() {},
    start
  })
  buttons.get('▶   Play the recordings')()
  for (const [i, answer] of ['A folder', 'Running footsteps', 'The basement'].entries()) {
    expect(start).not.toHaveBeenCalled()
    expect(buttons.has(answer)).toBe(false)
    expect(buttons.has('Skip story')).toBe(false)
    clips.at(-1).onended()
    if (i === 0) {
      buttons.get('A line of code')()
      expect(clips.length).toBe(1)
      buttons.get('↺ Replay')()
      expect(buttons.has(answer)).toBe(false)
      clips.at(-1).onended()
    }
    buttons.get(answer)()
  }
  expect(start).toHaveBeenCalledOnce()
})
test('the gate holds the player until both stealth actions are used', () => {
  vi.stubGlobal(
    'Audio',
    class {
      pause() {}
      play() {
        return Promise.resolve()
      }
    }
  )
  const g = gate({ root: { position: { set() {} }, rotation: {} }, pose() {} })
  function step(light, crouch) {
    g.update({
      game: { light, crouch },
      pos: { x: 0, z: 20 },
      dt: 0.05,
      time: 0,
      stats: {},
      message: {},
      tip: {},
      directions: {}
    })
  }
  for (let i = 0; i < 50; i++) {
    step(true, true)
    step(false, false)
  }
  expect(g.blocked(17)).toBe(true)
  for (let i = 0; i < 50; i++) step(false, true)
  expect(g.blocked(17)).toBe(false)
  g.update({ pos: { z: 11 }, message: {} })
  expect(g.blocked(2)).toBe(false)
})
