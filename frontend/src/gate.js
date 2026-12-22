import tracks from './keeper.json'
// The keeper makes the player practice stealth before the first costly encounter.
export function gate(widow) {
  const clips = [3, 4].map((i) => new Audio('/manor/keeper-' + i + '.mp3'))
  let state = 'watch',
    withdraw = 0,
    current
  function play(i, quiet) {
    current?.pause()
    current = clips[i]
    current.muted = quiet
    current.play().catch(() => {})
  }
  return {
    pause() {
      current?.pause()
    },
    resume(quiet) {
      if (current && !current.ended) {
        current.muted = quiet
        current.play().catch(() => {})
      }
    },
    blocked(z) {
      return (state === 'watch' || state === 'seen' || state === 'retreat') && z < 19.2
    },
    update({ pos, game, dt, time, quiet, soft, tip, directions, message, stats }) {
      if (state === 'done') {
        stats.textContent = ''
        if (game.crouch || !game.light)
          tip.textContent = 'C   Stand or crouch    ·    F   Toggle flashlight'
        return
      }
      const actor = widow.root
      if (state === 'clear') {
        if (pos.z < 12) {
          state = 'done'
          message.textContent = 'You made it. Press C to stand and F to restore your light.'
        }
        return
      }
      const distance = Math.max(0, Math.min(1, (28 - pos.z) / 7))
      actor.visible = true
      actor.position.set(0, -0.47, 14 + 3.45 * distance)
      actor.rotation.y = Math.atan2(pos.x, pos.z - actor.position.z)
      widow.pose(soft ? 0 : time, false)
      stats.textContent =
        'BLACKTHORN GATE   /   ' +
        (game.light ? 'LIGHT ON' : 'LIGHT OFF') +
        '   ·   ' +
        (game.crouch ? 'CROUCHED' : 'STANDING')
      directions.textContent = 'Walk to the gate. Watch the woman between the lanterns.'
      if (state === 'watch' && pos.z <= 23) {
        state = 'seen'
        play(0, quiet)
      }
      if (state === 'watch') return
      stats.className = 'danger'
      tip.textContent = 'F   Flashlight     ·     C   Crouch     ·     WASD   Move'
      message.textContent = tracks[3].cues[0][1]
      directions.textContent = game.light
        ? 'F   ·   Extinguish the flashlight'
        : !game.crouch
          ? 'C   ·   Crouch beneath her gaze'
          : 'Stay low. Wait for her to turn.'
      if (state === 'seen' && !game.light && game.crouch) state = 'retreat'
      if (state === 'retreat') {
        withdraw = Math.min(1, withdraw + dt * 0.52)
        actor.rotation.y = -Math.PI * 0.5 * Math.min(1, withdraw * 4)
        actor.position.x = -6 * withdraw ** 2
        actor.position.z -= 3 * withdraw
        if (withdraw >= 1) {
          state = 'clear'
          actor.visible = false
          play(1, quiet)
        }
      }
    },
    passed() {
      return state === 'clear'
    }
  }
}
