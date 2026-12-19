// Scares share one clock with the simulation. No timed callback can fire behind a paused game.
export function haunting() {
  const screen = document.createElement('div')
  screen.id = 'terror'
  screen.hidden = true
  const faces = ['widow', 'father'].map((id) => {
    const image = new Image()
    image.src = '/manor/' + id + '.jpg'
    image.alt = ''
    screen.append(image)
    return image
  })
  const rim = document.createElement('div')
  rim.className = 'stain'
  screen.append(rim)
  document.body.append(screen)
  const sounds = {},
    played = new Set()
  let output,
    ctx,
    remaining = 0,
    style = 0,
    cooldown = 0,
    impact = false
  function connect(context, master) {
    ctx = context
    output = master
    for (const id of [
      'slam',
      'inhale',
      'wail',
      'choke',
      'volumes',
      'pounding',
      'knell',
      'ticks',
      'rattle',
      'paper'
    ]) {
      fetch('/manor/' + id + '.mp3')
        .then((res) => res.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .then((sample) => (sounds[id] = sample))
        .catch(() => {})
    }
  }
  function play(id, level = 1, speed = 1) {
    if (!sounds[id] || !ctx) return
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    gain.gain.value = level
    source.buffer = sounds[id]
    source.playbackRate.value = speed
    source.connect(gain).connect(output)
    source.start()
  }
  function trigger(kind, soft, forced = false) {
    if (soft || remaining > 0 || (!forced && cooldown > 0)) return false
    style = kind
    remaining = 1.18
    impact = false
    cooldown = 5.5
    play('slam', 0.65, 0.84 + Math.random() * 0.3)
    return true
  }
  function once(key, test, kind, soft) {
    if (!test || played.has(key)) return
    if (trigger(kind, soft)) played.add(key)
  }
  function frame(dt, { soft, pos, plan, level, entered, room, found, torch, beam, lamps, hemi }) {
    cooldown -= dt
    if (soft) {
      remaining = 0
      screen.hidden = true
      return
    }
    const stairs = -pos.z - plan.depth
    if (!played.has('whisper') && pos.z < 12) {
      play('inhale', 0.85)
      played.add('whisper')
    }
    once('threshold', pos.z < 3.5 && !entered, 0, soft)
    once('basket', found === 1, 2, soft)
    once('portrait', stairs > 5.9 && level > 3.2, 3, soft)
    once('return', level > 4.55 && stairs < -1, 0, soft)
    if (!remaining) {
      screen.hidden = true
      return
    }
    const t = 1.18 - remaining
    remaining = Math.max(0, remaining - dt)
    // Kill the house lights, then cut from the void into a full-frame apparition.
    torch.intensity = 0.04
    beam.intensity = 0.1
    hemi.intensity = 0.04
    for (const l of lamps) l.intensity = 0
    const delay = [0.19, 0.32, 0.14, 0.38][style],
      u = t - delay
    if (u < 0) {
      screen.hidden = true
      return
    }
    if (!impact) {
      play(style % 2 ? 'choke' : 'wail', 0.96, style === 2 ? 0.79 : style === 3 ? 0.68 : 1)
      impact = true
    }
    screen.hidden = false
    const img = faces[style % 2]
    faces.forEach((f) => (f.hidden = f !== img))
    const rush = Math.min(1, u / 0.124)
    const scale = 0.43 + 1.05 * (1 - (1 - rush) ** 3) + 0.08 * Math.sin(21 * u)
    const x = (style === 1 ? -25 : style === 3 ? 27 : 0) * (1 - rush) + Math.sin(u * 93) * 1.1
    const tilt = [-5, 12, 162, -16][style] + Math.sin(u * 70) * 2
    img.style.transform =
      'translate(' +
      (-50 + x) +
      '%,' +
      (-43 + 1.7 * Math.sin(78 * u)) +
      '%) rotate(' +
      tilt +
      'deg) scale(' +
      scale +
      ')'
    img.style.filter =
      'brightness(' + (1.4 + 0.3 * Math.sin(16 * u)) + ') saturate(.68) contrast(1.12)'
    screen.style.opacity = String(Math.min(1, remaining / 0.19))
  }
  return {
    connect,
    trigger,
    play,
    frame,
    get active() {
      return remaining > 0
    },
    hide() {
      screen.hidden = true
      remaining = 0
    }
  }
}
