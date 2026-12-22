import { recording } from './recording'
import { gate } from './gate'
import './chapter.css'
import { predator, crypt, widow } from './corruption'
import { ritual, diary, curse } from './ritual'
import * as T from 'three'
import sample from './house.json'
import { manor } from './manor'
import { height, roles, makePlan, locate, elevation, walkable, waypoint } from './layout'
import { galleryOfSouls } from './souls'
import { haunting } from './dread'
import { loaded } from './models'
const root = document.querySelector('#root')
root.innerHTML =
  '<div id="hud"></div><div id="dot"></div><div id="tip"></div><div id="directions"></div><div id="lives"></div><div id="message"></div><section></section>'
const [hud, dot, tip, directions, lives, message, menu] = root.children
const renderer = new T.WebGLRenderer({ antialias: true }),
  camera = new T.PerspectiveCamera(72, 1, 0.045, 125)
document.body.append(renderer.domElement)
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.22
onresize = () => {
  renderer.setSize(innerWidth, innerHeight)
  renderer.setPixelRatio(Math.min(1.25, devicePixelRatio))
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
onresize()
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const v = T.Vector3,
  scene = new T.Scene(),
  pos = camera.position,
  ray = new T.Raycaster()
scene.background = new T.Color(0x111b2b)
scene.fog = new T.FogExp2(0x172739, 0.019)
const world = manor(scene)
const dread = haunting()
const torch = new T.PointLight(0xffc486, 9, 7),
  moon = new T.PointLight(0x92bdff, 25, 10)
const hemi = new T.HemisphereLight(0xa9c7ff, 0x685244, 0.87)
const lamps = Array.from({ length: 5 }, () => new T.PointLight(0xff893c, 18, 7))
const beam = new T.SpotLight(0xffe1b7, 25, 13, 0.79, 0.72)
beam.shadow.mapSize.set(1024, 1024)
beam.shadow.bias = -0.00035
beam.shadow.normalBias = 0.014
scene.add(torch, moon, beam, beam.target, ...lamps, hemi)
const dust = new T.BufferGeometry()
dust.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    Array.from({ length: 3000 }, () => Math.random() * 18 - 9),
    3
  )
)
const motes = new T.Points(
  dust,
  new T.PointsMaterial({
    color: 0xe0c191,
    size: 0.013,
    transparent: true,
    opacity: 0.55,
    depthWrite: false
  })
)
scene.add(motes)
let yaw = 0,
  pitch = 0,
  mode = 'forest',
  soft = false,
  quiet = false,
  keys = {},
  focus,
  life = 4,
  found = [],
  audio,
  master,
  notice = '',
  until = 0,
  time = 0,
  step = 0,
  beat = 0,
  variant = 0,
  drag = false,
  level = 0,
  plan,
  role,
  selected,
  entered = false,
  charges = 2,
  spellUntil = 0,
  lastAction = 0,
  mapFloor = 0
pos.set(0, 1.19, 28)
function sound(f, end, d, vol = 0.12, type = 'sine') {
  if (!audio) return
  let o = audio.createOscillator(),
    g = audio.createGain(),
    n = audio.currentTime
  o.type = type
  o.frequency.setValueAtTime(f, n)
  o.frequency.exponentialRampToValueAtTime(end, n + d)
  g.gain.setValueAtTime(vol, n)
  g.gain.exponentialRampToValueAtTime(0.0001, n + d)
  o.connect(g).connect(master)
  o.start()
  o.stop(n + d)
}
function say(s) {
  notice = s
  until = time + 4
}
function fright() {
  if (soft) {
    sound(68, 33, 0.6)
    return
  }
  variant = (variant + 1) % 4
  dread.trigger(variant, soft, true)
  sound(124, 24, 0.94, 0.27)
}
function audioOn() {
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = quiet ? 0 : 0.46
    master.connect(audio.destination)
    dread.connect(audio, master)
    for (let f of [43, 43.42, 65]) {
      const o = audio.createOscillator(),
        g = audio.createGain()
      o.frequency.value = f
      g.gain.value = 0.045
      o.connect(g).connect(master)
      o.start()
    }
  }
  audio.resume()
}
const assetStatus = loaded
  .then(() => {
    world.exteriorReady()
    return true
  })
  .catch((e) => {
    console.error(e)
    return false
  })
function put(tag, s = '', host = menu) {
  let n = document.createElement(tag)
  n.textContent = s
  host.append(n)
  return n
}
function button(s, fn, host = menu) {
  const b = put('button', s, host)
  b.onclick = fn
  return b
}
function show(state, title, sub) {
  dread.hide()
  stats.hidden = true
  root.classList.remove('slats')
  mode = state
  keys = {}
  drag = false
  focus = null
  document.exitPointerLock?.()
  menu.hidden = false
  menu.className = state
  menu.replaceChildren()
  for (let n of [hud, dot, tip, directions, lives, message]) n.hidden = true
  put('small', sub)
  if (state === 'forest') put('h1').innerHTML = 'The Last<br><em>Commit</em>'
  else put('h2', title)
}
function options() {
  const line = put('footer')
  function toggle(fn, caption) {
    let b = button(
      caption(),
      () => {
        fn()
        b.textContent = caption()
      },
      line
    )
  }
  toggle(
    () => (soft = !soft),
    () => (soft ? 'Reduced scares' : 'Full scares')
  )
  toggle(
    () => {
      quiet = !quiet
      if (master) master.gain.value = quiet ? 0 : 0.46
    },
    () => (quiet ? 'Sound off' : 'Sound on')
  )
}
function start(error = '', url = '') {
  show('forest', '', 'October 31   /   Blackthorn Woods')
  button('← Story', () => story())
  const form = put('form')
  const input = put('input', '', form)
  input.placeholder = 'github.com/owner/repository'
  input.value = url
  input.ariaLabel = 'Public GitHub link'
  input.autocomplete = 'off'
  const prompt = put('p', error || 'Offer the house a public GitHub repository.', form)
  button('Scan repository   →', () => {}, form)
  form.onsubmit = (e) => {
    e.preventDefault()
    let text = input.value.trim()
    if (!/^(https:\/\/)?github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(text)) {
      prompt.textContent = 'Use github.com/owner/repository'
      input.focus()
      return
    }
    scan(text)
  }
  button('Enter with the sample repository', () => scan('sample')).className = 'subtle'
  options()
}
async function scan(url) {
  audioOn()
  sound(160, 34, 2, 0.16)
  show(
    'scan',
    'The woods are listening…',
    url === 'sample' ? 'Opening the sample' : 'Reading the repository'
  )
  const abort = new AbortController()
  button('Go back', () => {
    abort.abort()
    start()
  })
  try {
    let data = sample
    if (url !== 'sample') {
      const res = await fetch('/api/house', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo_url: url }),
        signal: abort.signal
      })
      if (!res.ok) throw Error((await res.json()).detail || 'Unable to read that repository.')
      data = await res.json()
    }
    if (abort.signal.aborted) return
    const findings = Object.values(data.rooms).flat()
    if (!findings.length) return start('No curses detected in these files. Try another house.', url)
    show('scan', 'The house takes shape…', data.files + ' eligible files read')
    if (!(await assetStatus)) throw Error('A model failed to load. Reload to retry.')
    choose(data, findings)
  } catch (e) {
    if (!abort.signal.aborted) start(e.message || 'The scan failed.', url === 'sample' ? '' : url)
  }
}
function choose(data, findings) {
  show(
    'choose',
    'Choose your soul',
    data.files +
      ' files   /   ' +
      Object.keys(data.rooms).length +
      ' folders   /   ' +
      findings.length +
      ' findings'
  )
  galleryOfSouls(menu, roles, (choice) => {
    const [id, title, category, skill] = choice
    const count = findings.filter((x) => id === 'witch' || x.role === id).length
    let b = button('', () => {
      role = choice
      plan = makePlan(data, id)
      world.construct(plan)
      enemy = predator(scene, plan)
      pitch = 0.228
      selected = plan.rooms.find((r) => r.items.length)
      sound(523, 98, 0.88)
      play()
      say('Eleanor’s warning   ·   Do not let her see your light.')
    })
    b.disabled = !count
    put('strong', title, b)
    put('span', category + '  ·  ' + count, b)
    put('p', count ? skill : 'No matching findings', b)
    return b
  })
  button('←   Return to the woods', () => start())
}
function play() {
  if (!entered) sentry.resume(quiet)
  mode = 'walk'
  focus = null
  keys = {}
  menu.hidden = true
  for (let n of [hud, dot, tip, directions, lives, message]) n.hidden = false
  audioOn()
  try {
    renderer.domElement
      .requestPointerLock?.()
      ?.catch(() => say('Drag to look or turn with arrow keys.'))
  } catch {}
}
function pause() {
  if (!entered) sentry.pause()
  show('pause', 'The house waits', 'Your candles are safe')
  put(
    'p',
    'WASD walk · Shift sprint · C crouch · F light · H hide near desk · J diary · E inspect · M map · B basket · Q ability · Rest in cleared rooms with light on.'
  )
  button('Resume', play)
  button('Open basket', () => basket(false))
  if (entered && !basement) button('Floor plan', openMap)
  options()
  button('Leave this hunt', () => location.reload())
}
function basket(end) {
  show(
    'basket',
    end ? (life ? 'The curse is lifted' : 'The house keeps you') : 'Field basket',
    found.length + ' / ' + plan.total + ' findings   ·   ' + role[1]
  )
  button(
    end || endingTitle ? 'Play again' : 'Back to the hunt',
    end || endingTitle ? () => location.reload() : play
  )
  const page = put('article')
  if (!found.length)
    put('p', 'Empty. Follow the riddle in each room and search the furniture.', page)
  for (const t of found.slice().reverse()) {
    const b = t.bug
    put(
      'p',
      t.name + '   /   ' + b.file + ' #' + b.line + '\n' + b.explanation + ' ' + b.suggestion,
      page
    )
  }
}
function openMap() {
  if (!entered) {
    say('Enter the mansion to read the floor plan.')
    return
  }
  show('map', 'Blackthorn Manor', 'Choose a room to track   ·   M to close')
  mapFloor = Math.round(level / height)
  const sheet = put('div')
  const tabs = put('nav', '', sheet),
    scroll = put('article', '', sheet)
  const floors = ['Ground floor', 'Upper floor']
  function draw() {
    tabs.replaceChildren()
    scroll.replaceChildren()
    for (let f of [0, 1])
      button(
        floors[f],
        () => {
          mapFloor = f
          draw()
        },
        tabs
      ).className = f === mapFloor ? 'active' : ''
    const table = put('div', '', scroll)
    table.className = 'floor'
    let current = locate(plan, pos)
    const landing = put(
      'div',
      mapFloor ? '↓   Stairs to ground floor' : '↑   Stairs to upper floor',
      table
    )
    landing.className = 'wide'
    let marker
    for (let row = plan.depth / 8 - 1; row >= 0; row--) {
      const z = -4 - row * 8
      for (let k of [-1, 0, 1]) {
        if (!k) {
          let here =
            !current &&
            mapFloor === Math.round(level / height) &&
            Math.min(plan.depth / 8 - 1, Math.max(0, Math.floor(-pos.z / 8))) === row
          let n = put('div', here ? '▲' : '·', table)
          n.className = 'hall'
          if (here) {
            n.title = 'Your position'
            marker = n
            n.style.transform = 'rotate(' + -yaw + 'rad)'
          }
          continue
        }
        let room =
          plan.rooms[row * 2 + (k > 0 ? 1 : 0) + mapFloor * Math.ceil(plan.rooms.length / 2)]
        if (
          !room ||
          room.floor !== mapFloor ||
          (game.mind < 35 &&
            room !== current &&
            room.items.length === room.found &&
            room !== selected)
        ) {
          put('div', '', table)
          continue
        }
        const b = button(
          '',
          () => {
            selected = room
            play()
            say('Tracking ' + room.name + ' · /' + room.folder)
          },
          table
        )
        b.className = room === selected ? 'tracked' : ''
        if (room === current) {
          put('small', 'YOU ARE HERE', b)
          marker = b
        }
        put('strong', room.name, b)
        put('span', '/' + room.folder, b)
        put(
          'small',
          room.items.length
            ? room.found === room.items.length
              ? 'Cleared'
              : room.items.length - room.found + ' hidden'
            : 'No curses',
          b
        )
      }
    }
    put('div', mapFloor ? 'South gallery' : 'Front doors   /   Woods', table).className = 'wide'
    marker?.scrollIntoView({ block: 'nearest' })
  }
  draw()
  button('Resume   /   M', play)
}
function currentTarget(room) {
  return room?.targets?.find((t) => !t.done && t.bug)
}
const vision = widow(scene)
const sentry = gate(vision)
const stats = put('div', '', root)
stats.id = 'vitals'
stats.hidden = true
let enemy, puzzle, basement, lastRoom, endingTitle
const game = {
  mind: 100,
  energy: 100,
  light: true,
  crouch: false,
  hidden: false,
  dead: 0,
  phase: 0,
  noise: 0,
  alert: '',
  final: false,
  left: 15
}
function story() {
  recording({ show, menu, put, button, audioOn, sound, start, options, muted: () => quiet })
}
function journal() {
  const room = locate(plan, pos),
    target = currentTarget(room)
  show('journal', room?.name || 'Keeper’s diary', room ? '/' + room.folder : '31 October 1893')
  put(
    'p',
    game.final
      ? 'The last door is beneath the main staircase. Reach its foot on the ground floor.'
      : target
        ? diary(target.bug) + '\n\n“' + target.hint + '”'
        : room
          ? 'This room is quiet. Rest under the candlelight.'
          : 'Choose a folder on the map. Enter its room to reveal the next diary entry.'
  ).className = 'entry'
  button('Close diary   /   J', play)
}
function hurt(reason) {
  if (!life) return
  life--
  game.mind = Math.max(10, game.mind - 17)
  game.hidden = false
  game.dead = 0
  game.phase = 0
  game.noise = 0
  enemy.banish(9)
  say(reason + '   ·   One candle lost')
  if (!life) {
    basket(true)
    return
  }
  fright()
}
function cast() {
  if (!charges || !entered || basement || game.hidden || game.dead > 0 || game.phase > 0) return
  const room = locate(plan, pos),
    id = role[0]
  if (id === 'ghost') {
    game.phase = 7
    spellUntil = time + 7
    const adjacent =
      room ||
      plan.rooms.find(
        (r) => r.floor * height === level && Math.abs(r.z - pos.z) < 3.2 && pos.x * r.k > 0.75
      )
    if (adjacent) {
      pos.x = room ? adjacent.k * 1.1 : adjacent.k * 4.36
      pos.z = adjacent.z
      yaw = (adjacent.k * (room ? 1 : -1) * Math.PI) / 2
    }
    say('Veil lifted   ·   Cross the walls unseen')
  } else if (id === 'reaper') {
    enemy.banish(17)
    game.noise = 0
    dread.play('knell', 0.43)
    say('Scythe raised   ·   She is banished for 17 seconds')
  } else if (id === 'skeleton') {
    game.dead = 6
    enemy.banish(7)
    say('Playing dead   ·   Wait for her to pass')
  } else {
    if (!currentTarget(room)) {
      say('Cast your ritual in a cursed room.')
      return
    }
    spellUntil = time + 10
    game.noise = 35
    say('Ritual cast   ·   She heard you')
  }
  charges--
  sound(218, 784, 0.7)
}
function hide() {
  if (game.hidden) {
    game.hidden = false
    game.light = false
    pos.copy(game.returnTo)
    return
  }
  if (role[0] === 'ghost') {
    say('Ghosts cannot hide. Use Q to phase.')
    return
  }
  const shelter = locate(plan, pos)
  const bed = shelter?.theme === 5 && Math.abs(pos.x) < 6.4
  const wardrobe = shelter && Math.abs(pos.x) < 5.5 && !bed
  if (!wardrobe && !bed && (!shelter || Math.abs(pos.x) < 7.1)) {
    say('H near the wardrobe by the door, the bed, or the desk.')
    return
  }
  game.light = false
  game.hidden = true
  game.returnTo = pos.clone()
  const r = locate(plan, pos)
  game.wardrobe = wardrobe
  if (wardrobe) {
    pos.set(r.k * 4.05, level + 1.57, r.z + 1.88 * r.k)
    yaw = (-r.k * Math.PI) / 2
    pitch = 0
    return
  }
  if (bed) {
    pos.set(r.k * 4.82, level + 0.21, r.z - 1.95 * r.k)
    yaw = r.k > 0 ? Math.PI : 0
    pitch = 0.06
    return
  }
  pos.set(r.k * 9.46, level + 0.49, r.z)
  yaw = (r.k * Math.PI) / 2
  pitch = 0
}
function inspect() {
  if (mode !== 'walk' || !life || game.hidden || game.dead > 0 || dread.active) return
  if (basement) {
    if (pos.z < -10) terminal()
    else say('Run to the green screen.')
    return
  }
  if (game.final) {
    if (atHatch()) descend()
    else say('Reach the foot of the main staircase.')
    return
  }
  if (!focus || focus.done || time - lastAction < 0.38) return
  lastAction = time
  const t = focus
  if (!t.bug) {
    say('Nothing bound here.   ·   ' + (currentTarget(t.room)?.hint || 'Room cleared.'))
    return
  }
  show(
    'ritual',
    t.name,
    t.bug.file + '   /   ' + (t.bug.line ? 'Line ' + t.bug.line : 'Repository root')
  )
  puzzle = ritual(t.bug, {
    put,
    button,
    sound,
    soft,
    leave: play,
    fail() {
      play()
      game.noise = 32
      game.mind = Math.max(0, game.mind - 14)
      say('The seal broke. She heard you.')
      fright()
    },
    win() {
      t.done = true
      found.push(t)
      t.room.found++
      game.mind = Math.min(100, game.mind + 7)
      sound(523, 1046, 0.8)
      if (!currentTarget(t.room)) selected = plan.rooms.find((r) => r.found < r.items.length)
      show('journal', 'Soul recovered', t.bug.file + '   /   Line ' + t.bug.line)
      put('p', t.bug.explanation + '\n\n' + t.bug.suggestion).className = 'entry'
      const final = found.length === plan.total
      if (final)
        put(
          'p',
          'The front doors have sealed. Get to the foot of the main stairs downstairs. Press E to descend, then run to the terminal.'
        )
      button(final ? 'Begin the last escape →' : 'Return to the hunt →', () => {
        play()
        if (final) {
          game.final = true
          game.light = true
          game.crouch = false
          game.energy = 100
          game.phase = 0
          enemy.banish(4)
          dread.play('slam', 0.75)
          say('LOCKDOWN   ·   Get downstairs')
        }
      })
    }
  })
}
function atHatch() {
  return level === 0 && Math.abs(pos.x) < 1.86 && Math.abs(pos.z + plan.depth) < 2.65
}
function descend() {
  stats.hidden = false
  lives.hidden = true
  basement ??= crypt()
  enemy.banish(60)
  game.left = 15
  pos.set(0, 1.62, 0.1)
  yaw = 0
  pitch = -0.21
  game.dead = 0
  game.hidden = false
  game.crouch = false
  keys = {}
  until = 0
  mark.visible = false
  dread.play('pounding', 0.6)
}
function end(title, text) {
  endingTitle = title
  show('ending', title, 'The Last Commit    /    ' + found.length + ' souls')
  put('p', text)
  button('Review findings', () => basket(false))
  button('Play again', () => location.reload())
}
function terminal() {
  show('terminal', 'BLACKTHORN   //   LOCAL SIMULATION', 'Basement   ·   fictional terminal')
  put(
    'pre',
    '> git status\n' +
      found.length +
      ' corrupted souls recovered.\n1 remaining presence detected.\n\n> git commit -m "The Last Commit"\n\nRelease everyone, including the presence? [Y/N]'
  )
  button('[ Y ]   Release everyone', () => decide(true))
  button('[ N ]   Seal the house', () => decide(false))
}
function decide(yes) {
  if (mode !== 'terminal') return
  if (yes)
    end(
      'The last passenger',
      'The family walked out into the dawn. Somewhere in your repository, a new author has started typing.'
    )
  else if (game.mind >= 60)
    end(
      'The keeper',
      'You recognize your own handwriting. You seal the widow inside and guide the family out through the walls. No message follows you home.'
    )
  else
    end(
      'The inheritance',
      'The door seals from outside. You take up the pen and begin a letter to the next person who opens this house.'
    )
}
function cellarFrame(dt) {
  game.left -= dt
  stats.hidden = false
  lives.hidden = true
  basement.update(time, game.left, pos, soft)
  renderer.render(basement.scene, camera)
  hud.textContent = 'The basement'
  stats.textContent = 'LOCKDOWN   ' + Math.ceil(game.left) + ' s'
  stats.className = 'danger'
  directions.textContent =
    pos.z < -10 ? 'E   ·   Connect to the terminal' : 'Run down the stairs to the green terminal'
  tip.textContent = 'WASD    ·    Shift to run'
  message.textContent = ''
  if (game.left <= 0) {
    show('ending', 'Too late', 'The Corruption reached the terminal')
    button('Retry the descent', () => {
      descend()
      play()
    })
    button('Start over', () => location.reload())
  }
}
function survive(dt, room) {
  stats.hidden = false
  world.curse(roles.indexOf(role), found.length / plan.total, game.final)
  root.classList.toggle('slats', !!(game.hidden && game.wardrobe))
  if (lastRoom !== room && lastRoom?.falseExit) lastRoom.falseExit.visible = false
  if (room !== lastRoom) {
    if (room) {
      room.visits = (room.visits || 0) + 1
      if (
        !soft &&
        !game.final &&
        room.visits > 1 &&
        room.found === room.items.length &&
        room.items.length &&
        !room.returned
      ) {
        room.returned = true
        game.noise = 22
        game.mind = Math.max(0, game.mind - 9)
        dread.trigger(2, soft)
        say('The room remembers you. Light your torch to drive her out.')
      }
      if (!room.read && currentTarget(room)) {
        const b = currentTarget(room).bug
        room.read = true
        say(
          '“They buried it in ' +
            b.file +
            ', line ' +
            b.line +
            '. It knows you’re here.”\nJ   Read the diary'
        )
      }
    }
    lastRoom = room
  }
  game.phase = Math.max(0, game.phase - dt)
  game.dead = Math.max(0, game.dead - dt)
  const safe =
    !game.final && (pos.z > 0 || (room && room.found === room.items.length && game.light))
  game.safe = !!safe
  vision.root.visible = false
  if (room && room.targets && !game.hidden && !game.final) {
    const leak = room.targets.find((t) => t.bug && !t.done && curse(t.bug) === 'flood')
    if (leak) {
      room.water = (room.water || 0) + dt
      room.ink.visible = true
      room.ink.position.y = Math.min(0.67, 0.08 + room.water * 0.012) + 0.018 * Math.sin(time * 3)
      if (room.water > 42) {
        game.noise = 19
        room.water = 0
        say('The pipe burst. She heard it.')
      }
    } else room.ink.visible = false
    if (room.mirror) room.mirror.visible = !soft && (game.mind < 45 || game.alert === 'HUNTED')
    room.falseExit.visible = !!(!soft && !room.looped && game.mind < 55)
    if (room.falseExit.visible && Math.abs(pos.x) < 3.5 && room.entered) {
      room.looped = true
      room.falseExit.visible = false
      pos.set(6 * room.k, level + 1.62, room.z)
      yaw = (room.k * Math.PI) / 2
      dread.play('pounding', 0.47)
      say('That was the way out. Try again.')
    }
  }
  if (!game.light) {
    beam.intensity = 0
    torch.intensity = 0.32
  }
  if (game.final) {
    world.flames.forEach((f) => (f.visible = false))
    lamps.forEach((l) => (l.intensity *= 0.11))
  }
  if (!entered) {
    sentry.update({ pos, game, dt, time, quiet, soft, tip, directions, message, stats })
    if (sentry.passed()) {
      stats.className = ''
      directions.textContent = 'Stay low. Go through the gate. Now.'
      message.textContent = ''
    }
    return
  }
  if (game.hidden && !room) game.hidden = false
  const at = new v(pos.x, level, pos.z)
  game.alert = pos.z > 0 ? '' : enemy.step(dt, time, at, room, game, dread.play, soft)
  enemy.root.visible = enemy.root.visible && pos.z <= 0
  game.noise = Math.max(0, game.noise - dt * 8)
  if (!soft && game.mind < 55 && time > (game.fakeStep || 0)) {
    game.fakeStep = time + 5 + Math.random() * 9
    dread.play('slam', 0.15, 0.48)
  }
  if (game.alert === 'caught') {
    hurt('She caught you')
    return
  }
  game.mind = T.MathUtils.clamp(
    game.mind +
      dt *
        (safe ? 6 : game.hidden ? 1 : game.alert === 'HUNTED' ? -2.6 : game.light ? -0.18 : -0.84),
    0,
    100
  )
  if (!soft && game.mind < 45) {
    const echo = Math.sin(time * 1.71)
    if (echo > 0.78 && !room && level === 0 && pos.z > -plan.depth + 4) {
      vision.root.visible = true
      vision.root.position.set(0, 0, pos.z - 3.6)
      vision.pose(time, true)
    }
    camera.rotation.z = 0.025 * Math.sin(2 * time)
    if (Math.sin(time * 0.86) > 0.94 && time > until) {
      dread.play('inhale', 0.47, 0.63)
      say('Someone is breathing behind you.')
    }
  }
  if (!soft && room?.paintings)
    for (const frame of room.paintings) {
      frame.rotation.y = T.MathUtils.clamp((pos.z - room.z) * room.k * 0.18, -0.27, 0.27)
    }
  if (!soft && room?.targets) {
    for (const t of room.targets) {
      if (t.id === 'chair') t.item.rotation.z = 0.058 * Math.sin(time * 2.9)
    }
  }
  stats.className = game.alert || game.mind < 35 ? 'danger' : ''
  stats.textContent =
    'SANITY ' +
    Math.ceil(game.mind) +
    '    STAMINA ' +
    Math.ceil(game.energy) +
    '\n' +
    (game.hidden
      ? 'HIDDEN   ·   H to emerge'
      : game.dead
        ? 'PLAYING DEAD'
        : game.phase
          ? 'PHASING'
          : game.alert || (safe ? 'SANCTUARY' : game.light ? 'LIGHT ON' : 'LIGHT OFF'))
  if (game.final) {
    directions.textContent = atHatch()
      ? 'E   ·   Descend to the basement'
      : room
        ? 'Return to the hall'
        : level > 0
          ? 'Descend the main stairs   ·   Use the side landing'
          : bearing(0, -plan.depth) + '   Basement beneath the stairs'
  } else if (room && !currentTarget(room))
    directions.textContent = game.light
      ? 'Sanctuary   ·   Stay to recover sanity   /   M to choose a room'
      : 'F   ·   Light the room to recover sanity'
  if (game.hidden || game.dead > 0)
    directions.textContent = game.hidden ? 'H   ·   Leave cover' : 'Stay still…'
}
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && mode === 'walk' && life) pause()
}
onblur = () => {
  if (mode === 'walk' && life) pause()
}
let press
renderer.domElement.onmousedown = (e) => {
  if (mode !== 'walk' || e.button !== 0) return
  if (document.pointerLockElement) inspect()
  else {
    drag = true
    press = [e.clientX, e.clientY]
  }
}
onmouseup = (e) => {
  if (drag && Math.hypot(e.clientX - press[0], e.clientY - press[1]) < 5) inspect()
  drag = false
}
onmousemove = (e) => {
  if (mode === 'walk' && (document.pointerLockElement || drag)) {
    yaw -= e.movementX * 0.002
    pitch -= e.movementY * 0.002
  }
}
onkeydown = (e) => {
  if (e.repeat || !life) return

  if (mode === 'terminal' && ['KeyY', 'KeyN'].includes(e.code)) decide(e.code === 'KeyY')
  if (mode === 'ritual' && e.code === 'Escape') {
    puzzle.back()
    return
  }
  if (mode === 'journal' && ['Escape', 'KeyJ'].includes(e.code)) {
    menu.querySelector('button').click()
    return
  }
  if (endingTitle) return
  if (
    (mode === 'map' && ['KeyM', 'Escape'].includes(e.code)) ||
    (mode === 'basket' && ['KeyB', 'Escape'].includes(e.code))
  ) {
    play()
    return
  }
  if (mode !== 'walk') return
  keys[e.code] = 1
  if (e.code === 'Escape') pause()
  if (e.code === 'KeyE') inspect()
  if (basement || mode !== 'walk') return
  if (e.code === 'KeyH' && entered && !game.final && !game.dead) {
    hide()
    return
  }
  if (game.hidden || game.dead) return
  if (e.code === 'KeyF') game.light = !game.light
  if (e.code === 'KeyC') game.crouch = !game.crouch
  if (e.code === 'KeyJ') journal()
  if (e.code === 'KeyB' || e.code === 'KeyG') basket(false)
  if (e.code === 'KeyM') openMap()

  if (e.code === 'KeyQ') cast()
}
onkeyup = (e) => (keys[e.code] = 0)
function move(dt) {
  const axis = (a, b) => (keys[a] || 0) - (keys[b] || 0)
  yaw += axis('ArrowLeft', 'ArrowRight') * dt * 2
  pitch = T.MathUtils.clamp(pitch + axis('ArrowUp', 'ArrowDown') * dt * 1.6, -1.48, 1.48)
  if (game.hidden) return
  if (game.dead > 0) {
    pos.y = level + 0.23
    return
  }
  const sprint =
    (keys.ShiftLeft || keys.ShiftRight) &&
    !game.crouch &&
    game.energy > 1 &&
    (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD)
  game.energy = T.MathUtils.clamp(game.energy + dt * (sprint ? -15 : 9), 0, 100)
  const delta = new v(axis('KeyD', 'KeyA'), 0, axis('KeyS', 'KeyW'))
    .normalize()
    .applyAxisAngle(new v(0, 1, 0), yaw)
    .multiplyScalar(dt * (sprint ? 5.3 : game.crouch ? 1.54 : 3.15))
  if (basement) {
    pos.add(delta)
    pos.x = T.MathUtils.clamp(pos.x, -1.44, 1.44)
    pos.z = T.MathUtils.clamp(pos.z, -11.38, 0.4)
    if (pos.z < -8 && pos.z > -10.95) pos.x = T.MathUtils.clamp(pos.x, -0.77, 0.61)
    pos.y = 1.62 - T.MathUtils.clamp(-pos.z * 0.49, 0, 2.66)
    return
  }
  const before = pos.clone()
  for (const axis of ['x', 'z']) {
    const next = pos.clone()
    next[axis] += delta[axis]
    if (!entered && sentry.blocked(next.z)) continue
    if (game.final && next.z > -0.48) continue
    if (walkable(plan, next.x, next.z, level, world.entrance.open, game.phase > 0)) {
      pos.copy(next)
      level = elevation(plan, pos.x, pos.z, level)
    }
  }
  let old = step
  if (before.distanceTo(pos) > 0.001 && entered)
    game.noise = Math.max(
      game.noise,
      (sprint ? 16 : game.crouch ? 1 : 4) * ({ skeleton: 1.45, reaper: 1.7 }[role[0]] || 1)
    )
  step += before.distanceTo(pos) * 3.7
  if (Math.floor(old / Math.PI) !== Math.floor(step / Math.PI))
    sound(90, 24, 0.19, 0.16, 'triangle')
  const steps = T.MathUtils.clamp((pos.z - 2.41) / 1.15, 0, 1)
  pos.y = level + (game.crouch ? 0.94 : 1.62) - 0.47 * steps + (soft ? 0 : 0.028 * Math.sin(step))
  // The first ascent in a distressed state folds a section of the stairs back on itself.
  if (
    !soft &&
    !game.final &&
    !game.folded &&
    game.mind < 65 &&
    before.z > -plan.depth - 6 &&
    pos.z <= -plan.depth - 6 &&
    Math.abs(pos.x) < 1.08
  ) {
    game.folded = true
    pos.z += 4
    level = elevation(plan, pos.x, pos.z, level)
    pos.y = level + 1.62
    dread.play('knell', 0.52)
    say('Floor XIII   ·   Keep climbing')
  }
  if (!entered && pos.z < -1.65) {
    entered = true
    until = 0
    openMap()
  }
}
function turnDoors(dt) {
  for (let d of world.doors) {
    const a = d.pos.distanceTo(new v(pos.x, level, pos.z)),
      want =
        plan &&
        (d.room
          ? (a < 2.65 && game.phase <= 0) ||
            (enemy.root.visible && d.pos.distanceTo(enemy.root.position) < 2.5)
          : a < 2.65 && !game.final)
          ? 1
          : 0
    if (want !== d.wanted && d.wanted !== undefined)
      sound(want ? 119 : 90, want ? 47 : 28, want ? 0.97 : 0.58, 0.054, 'sawtooth')
    const prior = d.open
    if (
      want &&
      !d.wanted &&
      d.wanted !== undefined &&
      d.room &&
      a < 2.65 &&
      entered &&
      !game.crouch
    )
      game.noise = Math.max(game.noise, 8)
    d.wanted = want
    d.open = T.MathUtils.clamp(d.open + (want ? dt : -dt) * 1.35, 0, 1)
    if (!soft && prior > 0 && d.open === 0) dread.play('slam', d.room ? 0.22 : 0.39, 0.68)
    d.leaves.forEach(
      (leaf, i) => (leaf.rotation.y = (i ? -1 : 1) * T.MathUtils.smoothstep(d.open, 0, 1) * 1.56)
    )
  }
}
const mark = new T.BoxHelper(undefined, 0xffc068)
scene.add(mark)
mark.visible = false
function bearing(x, z) {
  const relative = Math.atan2(x - pos.x, pos.z - z) + yaw
  return ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
    ((Math.round((relative * 4) / Math.PI) % 8) + 8) % 8
  ]
}
function feedback(room, dir) {
  let clue = currentTarget(room),
    near = Infinity
  focus = null
  mark.visible = false
  if (room?.g && !game.hidden && game.dead <= 0) {
    room.g.updateMatrixWorld()
    ray.camera = camera
    ray.set(pos, dir)
    ray.far = 2.85
    const first = ray.intersectObject(room.g, true)[0]
    focus = first?.object.userData.target
    if (clue) near = clue.pos.distanceTo(pos)
    if (near < 3.4 && time > beat) {
      sound(78, 39, 0.24, 0.21)
      beat = time + 0.28 + near * 0.32
    }
    if (!room.entered && Math.abs(pos.x) > 4) {
      room.entered = true
      sound(158, 28, 1.6, 0.06, 'sawtooth')
      if (!soft) dread.play('inhale', 0.43, 0.67 + room.theme * 0.08)
    }
  }
  const dst = waypoint(plan, pos, selected, level)
  const hunt = clue ? '“' + clue.hint + '”' : room ? 'No curses remain here.' : ''
  directions.textContent = !entered
    ? 'WASD   ·   Walk to the front doors'
    : pos.z > 0.2
      ? 'Return through the front doors'
      : room && clue
        ? hunt
        : dst
          ? bearing(dst[0], dst[1]) +
            '  ' +
            dst[2] +
            '  ·  ' +
            Math.ceil(Math.hypot(pos.x - dst[0], pos.z - dst[1])) +
            ' m'
          : hunt
  if (time < spellUntil && clue) {
    if (role[0] === 'witch') {
      mark.setFromObject(clue.item)
      mark.visible = true
    } else directions.textContent = bearing(clue.pos.x, clue.pos.z) + '   Follow the whisper'
  }
  hud.textContent = !entered
    ? 'Blackthorn Woods'
    : room
      ? room.name + '   /' + room.folder
      : level > 2
        ? 'Upper gallery'
        : 'Grand hall'
  let lifeKey = String(game.final) + life + '-' + charges + '-' + found.length
  if (lives.dataset.key !== lifeKey) {
    lives.dataset.key = lifeKey
    lives.replaceChildren()
    for (let i = 0; i < 4; i++)
      put('i', '', lives).className = !game.final && i < life ? 'lit' : 'spent'
    put('span', 'B   Basket   ' + found.length + ' / ' + plan.total, lives)
    put('span', role[1] + '   ·   Q × ' + charges, lives)
  }
  tip.textContent = focus
    ? focus.name + (focus.done ? '  ·  Searched' : '   /   Click or E to search')
    : entered
      ? 'M Map   ·   J Diary   ·   B Basket   ·   Q Power   ·   C Crouch   ·   F Light   ·   H Hide'
      : 'Shift   Run     ·     Mouse   Look     ·     Esc   Pause'
  dot.className = focus && !focus.done ? 'focus' : ''
  message.textContent = time < until ? notice : ''
}
function lighting(dir, room) {
  moon.color.set(0x92bdff)
  const outside = pos.z > 0
  if (outside) world.weather(time, soft, pos.z)
  scene.fog.density = outside ? 0.016 : 0.047
  scene.fog.color.set(outside ? 0x354147 : 0x192027)
  hemi.intensity = outside ? 1.09 : 0.53
  torch.position.copy(pos)
  beam.position.copy(pos).add(new v(0.25, 0.43, 0))
  beam.target.position.copy(pos).addScaledVector(dir, 3)
  const flicker = soft
    ? 1
    : 0.94 +
      0.047 * Math.sin(23 * time) +
      0.029 * Math.sin(time * 51) -
      0.37 * Math.pow(Math.max(0, Math.sin(time * 2.6)), 56)
  torch.intensity = (outside ? 4 : 3.85) * flicker
  beam.intensity = (outside ? 15 : 16) * flicker
  beam.castShadow = !outside
  torch.color.set(0xffbb76)
  if (outside) {
    moon.position.set(4, 13, 12)
    moon.intensity = 169
    moon.distance = 34
    lamps.forEach((l, i) => {
      const side = i % 2 ? 1 : -1
      if (i === 4) l.position.set(0, 2, 1.65)
      else if (i < 2) l.position.set(side * 2.36, 2.39, 3.24)
      else l.position.set(side * 3.08, 2.24, 13.5)
      l.intensity = (i === 4 ? 4 : i < 2 ? 11 : 14) * flicker
    })
  } else {
    moon.intensity = room ? 20 : pos.z < -plan.depth ? 9 : 36
    moon.distance = 11
    moon.position.set(room ? room.k * 9.8 : 0, level + 2.6, room ? room.z : -plan.depth - 6)
    lamps.forEach((l, i) => {
      l.position.set(
        (i % 2 ? 1 : -1) * 1.68,
        level + 2.42,
        Math.round(pos.z / 8) * 8 + (i < 2 ? -0.82 : i < 4 ? 6.98 : -6.98)
      )
      l.intensity = 13 * flicker
    })
    if (!room && -pos.z > plan.depth - 3) {
      for (let i = 0; i < 2; i++) {
        lamps[i].position.set(i ? 1.95 : -1.95, 6.5, -plan.depth - 9.2)
        lamps[i].intensity = 8 * flicker
      }
    }
    if (room) {
      lamps[0].position.set(room.k * 9.5, level + 1.5, room.z - 1)
      lamps[1].position.set(room.k * 5.4, level + 2.64, room.z + 1)
      lamps[0].intensity = 7 * flicker
      lamps[1].intensity = 5 * flicker
    }
  }
  world.flames.forEach(
    (s, i) => (s.material.opacity = (0.85 + 0.08 * Math.sin(time * 9 + i)) * flicker)
  )
  motes.position.set(pos.x, level + 1.9 + Math.sin(time * 0.4), pos.z)
  motes.rotation.y = time * 0.025
}
let last = performance.now()
function animate(now) {
  requestAnimationFrame(animate)
  let dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.075)
  last = now
  if (mode === 'ritual') {
    puzzle.tick(dt)
    return
  }
  if (
    mode.startsWith('story') ||
    ['journal', 'terminal', 'ending', 'map', 'basket', 'pause'].includes(mode)
  )
    return
  time += dt
  if (mode === 'walk' && life && !dread.active) move(dt)
  if (mode === 'map') return
  turnDoors(dt)
  const menuView = !plan
  const lens = menuView ? T.MathUtils.clamp((53 * 1.65) / camera.aspect, 48, 78) : 72
  if (camera.fov !== lens) {
    camera.fov = lens
    camera.updateProjectionMatrix()
  }
  camera.rotation.set(
    menuView ? 0.226 : pitch,
    menuView ? 0.274 + (soft ? 0 : 0.005 * Math.sin(time * 0.28)) : yaw,
    0,
    'YXZ'
  )
  if (basement) {
    if (mode === 'walk') cellarFrame(dt)
    return
  }
  const dir = camera.getWorldDirection(new v()),
    room = plan && locate(plan, pos)
  world.update(plan, pos, level)
  lighting(dir, room)

  if (mode === 'walk') {
    world.disturb(pos, plan, time, soft, dread.play)
    if (life && room?.haunt) {
      room.haunt({ dt, time, depth: Math.abs(pos.x) - 3, soft, dread, moon, lamps, beam, torch })
    }
    if (life) {
      feedback(room, dir)
      survive(dt, room)
    }
    if (!life) return
    dread.frame(dt, {
      soft,
      pos,
      plan,
      level,
      entered,
      room,
      found: found.length,
      torch,
      beam,
      lamps,
      hemi
    })
  }
  if (mode === 'choose') {
    moon.position.set(1.5, 3.2, 20.4)
    moon.distance = 6
    moon.intensity = 10
    torch.intensity = 11
    beam.intensity = 2
  }
  renderer.render(scene, camera)
}
story()
requestAnimationFrame(animate)
