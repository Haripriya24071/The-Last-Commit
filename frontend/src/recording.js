import tracks from './keeper.json'
const trials = [
  ['What becomes a room?', 'A folder', 'A line of code'],
  ['What brings her closer?', 'Running footsteps', 'Crouching in darkness'],
  ['Where do you take the souls?', 'The basement', 'The forest']
]
export function recording({ show, menu, put, button, audioOn, sound, start, options, muted }) {
  let silent = muted()
  function listen(index) {
    const { title, art, cues, duration } = tracks[index]
    show('story recording', title, 'RECORDING   0' + (index + 1) + '   /   03')
    menu.style.setProperty('--shot', 'url(/manor/' + art + ')')
    const voice = new Audio('/manor/keeper-' + index + '.mp3')
    voice.muted = index === 0 ? muted() : silent
    silent = voice.muted
    const label = put('div', 'Eleanor Blackthorn   ·   31 October 1893')
    label.className = 'speaker'
    const caption = put('p', '')
    caption.setAttribute('aria-live', 'polite')
    const bar = put('progress')
    bar.max = duration
    const controls = put('div')
    controls.className = 'transport'
    const toggle = button(
      'Pause',
      () => {
        if (voice.paused) run()
        else voice.pause()
      },
      controls
    )
    const mute = button(
      voice.muted ? 'Unmute voice' : 'Mute voice',
      () => {
        voice.muted = !voice.muted
        silent = voice.muted
        mute.textContent = voice.muted ? 'Unmute voice' : 'Mute voice'
      },
      controls
    )
    const sync = () => {
      bar.value = voice.currentTime
      const line = cues.filter(([at]) => at <= voice.currentTime).at(-1)?.[1] || '…'
      if (caption.textContent !== line) {
        caption.textContent = line
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
          caption.animate([{ opacity: 0.18 }, { opacity: 1 }], { duration: 250 })
      }
    }
    const visibility = () => {
      if (document.hidden) voice.pause()
    }
    document.addEventListener('visibilitychange', visibility)
    voice.ontimeupdate = sync
    voice.onpause = () => {
      toggle.textContent = '▶   Resume'
    }
    voice.onplaying = () => {
      toggle.textContent = 'Pause'
    }
    function run() {
      if (voice.error) voice.load()
      voice.play().catch(() => {
        toggle.textContent = '▶   Retry voice'
        caption.textContent = 'Playback stopped. Press retry to continue.'
      })
    }
    voice.onended = () => {
      document.removeEventListener('visibilitychange', visibility)
      voice.ontimeupdate = null
      bar.value = duration
      const [question, correct, other] = trials[index]
      caption.textContent = question
      controls.replaceChildren()
      const choices = index % 2 ? [correct, other] : [other, correct]
      for (const answer of choices)
        button(
          answer,
          () => {
            if (answer !== correct) {
              sound(105, 34, 0.53)
              caption.textContent = 'Listen again. ' + question
              return
            }
            sound(152, 46, 1.3)
            index === 2 ? start() : listen(index + 1)
          },
          controls
        ).className = 'answer'
      button('↺ Replay', () => listen(index), controls)
    }
    sound(145, 39, 1.75, 0.086)
    sync()
    run()
  }
  show('story title', '', 'Blackthorn Manor     ·     All Hallows’ Eve')
  menu.style.setProperty('--shot', 'url(/manor/eclipse.webp)')
  menu.querySelector('h2').outerHTML = '<h1>The Last<br><em>Commit</em></h1>'
  put('p', 'Three recordings were found beside the dead keeper. The last one is addressed to you.')
  button('▶   Play the recordings', () => {
    audioOn()
    listen(0)
  }).className = 'next'
  put('small', 'Voice & captions   ·   Headphones recommended').className = 'advice'
  options()
  for (let i = 0; i < 38; i++)
    put('i').style.cssText =
      'left:' +
      Math.random() * 96 +
      '%;top:' +
      Math.random() * 115 +
      '%;animation-delay:-' +
      Math.random() * 8 +
      's'
}
