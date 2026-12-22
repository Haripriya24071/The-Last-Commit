export function curse(b) {
  const type = b.type
  if (/secret|password|env|credential/.test(type)) return 'vault'
  if (/dead|unreachable/.test(type)) return 'pulse'
  if (/loop|circular|complex/.test(type)) return 'loop'
  if (/leak|unclosed|mutable/.test(type)) return 'flood'
  if (/unused|duplicate|import/.test(type)) return 'twins'
  if (/injection|eval|auth|debug/.test(type)) return 'poison'
  if (/catch|except|ignore|bypass/.test(type)) return 'fuse'
  return 'echo'
}
export function numbers(b) {
  let x = Number(b.line) || 1
  for (const c of b.file) x = (x * 31 + c.charCodeAt(0)) >>> 0
  return [x % 4, (x + 1 + ((x >> 4) & 1)) % 4, (x + 3) % 4, (x >> 8) & 3]
}
export function diary(b) {
  const line = b.line ? 'line ' + b.line : 'the very first page'
  return (
    '31 October, 1893\n“Someone has written ' +
    b.file +
    ' in my hand. At ' +
    line +
    ' I found ' +
    {
      vault: 'a key left out in plain sight. The lock still remembers it.',
      pulse: 'a body they swore was dead. Keep your hands still when it stirs.',
      loop: 'the same passage, again and again. Walk the route in reverse.',
      flood: 'a leak under the floor. The black water has reached the stairs.',
      twins: 'a name with no living owner. Leave the twins together.',
      poison: 'a stranger’s words mixed with ours. Strain them out before the toast.',
      fuse: 'a warning that someone silenced. Restore the current.',
      echo: 'a voice repeating my last words. Answer in the same order.'
    }[curse(b)] +
    '”'
  )
}
export function ritual(b, { put, button, sound, soft, fail, win, leave }) {
  const n = numbers(b),
    kind = curse(b)
  const journal = put('div', diary(b))
  journal.className = 'entry'
  const hint = put('p'),
    row = put('div')
  row.className = 'locks'
  const meter = put('progress')
  meter.max = 1
  meter.value = 0
  let elapsed = 0,
    closed = false,
    index = 0
  function finish(fn) {
    if (closed) return
    closed = true
    fn()
  }
  const bad = () => finish(fail),
    good = () => finish(win)
  const add = (s, fn) =>
    button(
      s,
      () => {
        if (!closed) fn()
      },
      row
    )
  const back = () => finish(leave)
  button('Withdraw   /   Esc', back)
  function click() {
    sound(230 + index * 73, 89, 0.22)
  }
  let update = () => {}
  if (kind === 'vault') {
    const code = [...String((Number(b.line) || 0) % 1000).padStart(3, '0')].reverse()
    hint.textContent =
      'Reverse the line number. Use its last three digits, padded with zeros first.'
    const wheels = code.map(() => add('0', () => {}))
    wheels.forEach(
      (w) =>
        (w.onclick = () => {
          click()
          w.textContent = (Number(w.textContent) + 1) % 10
        })
    )
    add('Unlock', () => (wheels.every((w, i) => w.textContent === code[i]) ? good() : bad()))
  } else if (kind === 'pulse') {
    const key = add('Take the key', () => (meter.value < 0.26 ? good() : bad()))
    hint.textContent = 'Take the key between heartbeats, while the pulse is below one quarter.'
    update = () => {
      meter.value = (1 + Math.cos(elapsed * (soft ? 2 : 3.7))) / 2
      key.classList.toggle('lit', meter.value < 0.26)
    }
  } else if (kind === 'flood') {
    const buttons = [0, 1, 2, 3].map((i) =>
      add(['I', 'II', 'III', 'IV'][i], () => {
        if (i !== n[index]) return bad()
        if (++index === 4) return good()
        click()
        light()
      })
    )
    function light() {
      buttons.forEach((o, i) => o.classList.toggle('lit', i === n[index]))
    }
    light()
    hint.textContent = 'Close each glowing valve before the ink reaches the ceiling.'
    update = () => {
      meter.value = elapsed / (soft ? 24 : 10)
      if (meter.value >= 1) bad()
    }
  } else if (kind === 'fuse') {
    const states = [false, false, false, false]
    const switches = states.map((_, i) =>
      add('○', () => {
        toggle(i)
        click()
        paint()
        if (states.every(Boolean)) good()
      })
    )
    function toggle(i) {
      for (let j = 0; j < 4; j++) if (Math.abs(i - j) <= 1) states[j] = !states[j]
    }
    function paint() {
      switches.forEach((o, i) => {
        o.textContent = states[i] ? '✦' : '○'
        o.classList.toggle('lit', states[i])
      })
      meter.value = states.filter(Boolean).length / 4
    }
    states.fill(true)
    toggle(n[0])
    toggle(n[1])
    paint()
    hint.textContent = 'Light every fuse. Flipping one also flips its immediate neighbors.'
  } else if (kind === 'twins') {
    hint.textContent = 'Remove the seal with no twin.'
    const a = ['♜', '♞', '♟', '♝', '♞', '♜', '♝']
    for (let j = 0; j < 7; j++) {
      const i = (j + n[0]) % 7
      add(a[i], i === 2 ? good : bad)
    }
  } else if (kind === 'poison') {
    const words = ['Ash', 'Thorn', 'Salt', 'Bone']
    hint.textContent =
      'The ledger permits only ' +
      words.filter((_, i) => i !== n[0]).join(', ') +
      '. Cast out the intruder.'
    words.forEach((s, i) => add(s, i === n[0] ? good : bad))
  } else {
    const marks = kind === 'loop' ? ['↑', '→', '↓', '←'] : ['♠', '♦', '♣', '♥']
    const goal =
      kind === 'loop'
        ? n
            .slice()
            .reverse()
            .map((i) => (i + 2) % 4)
        : n
    const labels = marks.map((s, i) =>
      add(s, () => {
        if (!ready) return
        if (i !== goal[index]) return bad()
        meter.value = ++index / 4
        click()
        if (index === 4) good()
      })
    )
    let ready = false
    const show = () => {
      hint.textContent = 'Remember    ' + n.map((i) => marks[i]).join('    ')
    }
    show()
    add('Replay', () => {
      elapsed = 0
      ready = false
      index = 0
      meter.value = 0
      show()
    })
    update = () => {
      const beat = Math.floor(elapsed / (soft ? 1.2 : 0.78))
      labels.forEach((b, i) => b.classList.toggle('lit', i === n[beat]))
      if (beat >= 4 && !ready) {
        ready = true
        hint.textContent =
          kind === 'loop'
            ? 'Retrace your steps. Reverse the order AND the direction.'
            : 'Repeat the four seals in order.'
      }
    }
  }
  return {
    back,
    tick(dt) {
      if (!closed) {
        elapsed += dt
        update()
      }
    }
  }
}
