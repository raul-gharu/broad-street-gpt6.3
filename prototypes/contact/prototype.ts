import Phaser from 'phaser'
import { Controls } from '../../src/engine/control'
import { Fight } from '../../src/rules/fight'
import { FRAME } from '../../src/rules/combat'
import { W, H, TOP, BOTTOM } from '../../src/rules/districts'
const button = document.querySelector('#menu') as HTMLButtonElement
const controls = new Controls(() => toggle())
let f = new Fight(),
  acc = 0
function toggle() {
  if (f.mode !== 'fighting')
    f = new Fight(
      f.mode === 'clear'
        ? { stage: (f.stage + 1) % 3, area: 0, score: f.score, bestChain: f.bestChain }
        : f.lastCheck
    )
  controls.flush()
  controls.enabled = !controls.enabled
  button.textContent = controls.enabled ? 'Pause' : 'Start'
}
window.addEventListener('keydown', (e) => {
  if (['Enter', 'KeyP', 'Escape'].includes(e.code)) {
    e.preventDefault()
    toggle()
  }
})
button.onclick = toggle
class Test extends Phaser.Scene {
  create() {
    const g = this.add.graphics(),
      label = this.add.text(12, 12, '', { fontSize: '16px' })
    const advance = (count: number) => {
      for (let i = 0; i < count && controls.enabled; i++) {
        f.step(controls.sample())
        f.events.length = 0
        if (f.mode !== 'fighting') {
          controls.enabled = false
          button.textContent = f.mode === 'defeat' ? 'Retry' : 'Next'
        }
      }
    }
    Object.assign(window, {
      advanceTime: (ms: number) => advance(Math.round(ms / FRAME)),
      render_game_to_text: () => JSON.stringify(f.snapshot()),
    })
    this.events.on('update', (_: number, ms: number) => {
      acc += Math.min(167, ms)
      advance(Math.floor(acc / FRAME))
      acc %= FRAME
      g.clear()
        .fillStyle(0x364250)
        .fillRect(0, TOP - 12, W, BOTTOM - TOP + 27)
      for (let x = 0; x < 3500; x += 96) g.lineStyle(1, 0x526070).lineBetween(x - f.cam, 310, x - f.cam, 520)
      for (const a of f.props)
        if (a.hp) g.fillStyle(a.hp === 1 ? 0x896162 : 0x9a7968).fillRect(a.x - f.cam - 28, a.y - 40, 56, 40)
      for (const a of f.items) g.fillStyle(0x5befcb).fillCircle(a.x - f.cam, a.y, 12)
      for (const b of f.rounds) g.fillStyle(0xffcf40).fillRect(b.x - f.cam, b.y - 68, 17, 6)
      for (const a of [...f.foes, f.player].sort((a, b) => a.y - b.y)) {
        const p = a === f.player,
          x = a.x - f.cam,
          y = a.y - a.z
        g.fillStyle(0x19202a).fillEllipse(x, a.y, 78, 18)
        g.fillStyle(a.hp === 0 ? 0x333333 : p ? 0xffeed8 : a.phase === 'tell' ? 0xffdf02 : 0xde5054).fillRect(
          x - 23,
          y - 102,
          46,
          102
        )
        g.fillStyle(0xffffff).fillRect(x - 24, y - 113, (48 * a.hp) / a.max, 5)
        if (['strike', 'move'].includes(a.phase)) g.fillStyle(0xf8923a).fillRect(x, y - 75, 80 * a.dir, 14)
      }
      label.setText([
        f.district.name + '  ' + f.area + '.' + f.wave + '   ' + (f.go ? 'GO >' : 'LOCK'),
        f.player.hp + ' hp / ' + f.focus + ' focus / ' + f.tier + ' suit / ' + f.ammo + ' ammo',
        f.player.phase +
          ' ' +
          (f.move || '') +
          ' / ' +
          f.combo +
          ' hits / ' +
          f.score +
          ' pts / ' +
          Math.round(this.game.loop.actualFps) +
          ' fps',
      ])
    })
  }
}
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'play',
  width: W,
  height: H,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  pixelArt: true,
  roundPixels: true,
  scene: Test,
  banner: false,
})
