import { describe, test, expect, vi } from 'vitest'
import { Vector3 } from 'three'
import { curse, diary, ritual, numbers } from './ritual'
import { route } from './corruption'
import { height } from './layout'
import sample from './house.json'
vi.mock('./models', () => ({}))
const all = Object.values(sample.rooms).flat()
function trial(type) {
  const b = all.find((x) => curse(x) === type)
  const buttons = [],
    win = vi.fn(),
    fail = vi.fn(),
    leave = vi.fn()
  const puzzle = ritual(b, {
    win,
    fail,
    leave,
    sound: () => {},
    soft: false,
    put: () => ({}),
    button: (textContent, onclick, row) => {
      const item = { textContent, onclick, classList: { toggle() {} } }
      if (row) buttons.push(item)
      return item
    }
  })
  return { puzzle, win, fail, leave, b, click: (i) => buttons[i].onclick() }
}
describe('Rituals', () => {
  test('all eight curses occur in the sample and diaries use real paths', () => {
    expect(new Set(all.map(curse)).size).toBe(8)
    for (const b of all) expect(diary(b)).toContain(b.file)
  })
  test('valves time out only once', () => {
    const { puzzle, fail } = trial('flood')
    puzzle.tick(11)
    puzzle.tick(3)
    expect(fail).toHaveBeenCalledTimes(1)
  })
  test('leaving a puzzle cancels its timer', () => {
    const { puzzle, leave, fail } = trial('flood')
    puzzle.back()
    puzzle.tick(11)
    expect(leave).toHaveBeenCalledOnce()
    expect(fail).not.toHaveBeenCalled()
  })
  for (const kind of ['loop', 'echo', 'fuse', 'flood']) {
    test(kind + ' admits a solution derived from the finding', () => {
      const { puzzle, win, fail, b, click } = trial(kind)
      let sequence = numbers(b)
      if (kind === 'loop') sequence = sequence.reverse().map((i) => (i + 2) % 4)
      if (kind === 'fuse') sequence = sequence.slice(0, 2)
      puzzle.tick(4)
      sequence.forEach(click)
      expect(win).toHaveBeenCalledOnce()
      expect(fail).not.toHaveBeenCalled()
    })
  }
  test('a key taken on a strong heartbeat fails', () => {
    const { click, puzzle, fail } = trial('pulse')
    puzzle.tick(0.03)
    click(0)
    expect(fail).toHaveBeenCalledOnce()
  })
})
test('pursuit uses the doors and stairs in both directions', () => {
  const a = new Vector3(-6, 0, -4),
    b = new Vector3(6, height, -12)
  const climb = route(a, b, 16)
  expect(climb).toContainEqual(new Vector3(0, 0, -16))
  expect(climb).toContainEqual(new Vector3(0, height, -24))
  expect(climb.at(-1)).toEqual(b)
  expect(route(b, a, 16)).toEqual([a, ...climb.slice(0, -1)].reverse())
})
