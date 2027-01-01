import Phaser from 'phaser'
import type { Controls } from '../engine/control'
import type { Profile } from '../rules/profile'
import { Fight, type Cue, type Actor, type Enemy } from '../rules/fight'
import { FRAME } from '../rules/combat'
import { costume } from '../rules/districts'
import { bake, Backdrop, preload } from './backdrop'
import { enemyPose, heroPose } from './poses'
import { Impacts } from './effects'

type Img = Phaser.GameObjects.Image
type Rig = { sprite: Img; shadow: Phaser.GameObjects.Ellipse; reflection?: Img; shine?: Img }
export type Presentation = {
  controls: Controls
  profile: Profile
  loading: (n: number) => void
  fail: () => void
  ready: () => void
  signal: (e: Cue) => void
  renderHud: (f: Fight) => void
  finish: (f: Fight) => void
}
export class LoadArt extends Phaser.Scene {
  private missing = false
  constructor(private hooks: Presentation) {
    super('load')
  }
  preload() {
    this.load.on('progress', (n: number) => this.hooks.loading(n))
    this.load.on('loaderror', () => {
      this.missing = true
    })
    preload(this)
  }
  create() {
    if (this.missing) {
      this.hooks.fail()
      return
    }
    bake(this)
    this.hooks.ready()
  }
}

export class Street extends Phaser.Scene {
  private f!: Fight
  private map!: Backdrop
  private vfx!: Impacts
  private rigs = new Map<number, Rig>()
  private rack: { sprite: Img; life: number }[] = []
  private echo = 0
  private acc = 0
  private prev = 0
  private live = false
  private halo!: Img
  private manual = new URLSearchParams(location.search).get('clock') === 'manual'
  constructor(private hooks: Presentation) {
    super('street')
  }
  init(data: { fight: Fight }) {
    this.f = data.fight
    this.acc = 0
    this.prev = 0
    this.echo = 0
    this.rack = []
    this.rigs.clear()
  }
  create() {
    this.map = new Backdrop(this, this.f.stage)
    this.vfx = new Impacts(this, this.hooks.profile)
    for (let i = 0; i < 10; i++)
      this.rack.push({
        sprite: this.add
          .image(0, 0, 'hero0', 0)
          .setVisible(false)
          .setOrigin(0.5, 128 / 136),
        life: 0,
      })
    this.halo = this.add.image(0, 0, 'lamp0').setScale(3).setBlendMode(Phaser.BlendModes.ADD)
    this.cameras.main.setRoundPixels(true)
    this.events.once('shutdown', () => {
      this.live = false
      this.rigs.clear()
      this.rack = []
    })
    this.live = true
    this.process()
    this.redraw(0)
  }
  private spawnRig(id: number, tex: string, actor: boolean, shadow: number, frame: number) {
    const sprite = this.add
      .image(0, 0, tex, frame)
      .setOrigin(0.5, actor ? 128 / 136 : 92 / 96)
      .setScale(1.5)
    const rig: Rig = {
      sprite,
      shadow: this.add.ellipse(0, 0, shadow, shadow * 0.23, 0x070c1a, 0.57).setDepth(35),
    }
    if (actor) {
      if (this.f.stage > 0)
        rig.reflection = this.add
          .image(0, 0, tex, frame)
          .setOrigin(0.5, 128 / 136)
          .setScale(1.44, 0.68)
          .setDepth(22)
          .setFlipY(true)
          .setAlpha(0.18)
      rig.shine = this.add
        .image(0, 0, 'lamp3')
        .setScale(1.89)
        .setDepth(100)
        .setBlendMode(Phaser.BlendModes.ADD)
    }
    this.rigs.set(id, rig)
    return rig
  }
  private process() {
    for (const e of this.f.events) {
      this.hooks.signal(e)
      this.vfx.on(e)
      if (e.kind === 'hurt') this.map.hurt()
      if (e.kind === 'slide') {
        const source = e.x === this.f.player.x ? this.f.player : this.f.foes.find((f) => f.x === e.x)
        const rig = this.rigs.get(source?.id ?? 0)
        const ghost = this.rack[this.echo++ % this.rack.length]
        if (rig) {
          const s = rig.sprite
          ghost.life = 13
          ghost.sprite
            .setTexture(s.texture.key, s.frame.name)
            .setPosition(s.x, s.y)
            .setFlipX(s.flipX)
            .setScale(s.scaleX, s.scaleY)
            .setDepth(s.depth - 0.25)
            .setVisible(true)
        }
      }
    }
    this.f.events.length = 0
  }
  private actor(a: Actor, frame: number, tex: string) {
    const x = Math.round(a.x),
      y = Math.round(a.y - a.z)
    const large = a.skin === 'ox' || a.skin === 'chime',
      hero = a.skin === 'hero'
    const rig = this.rigs.get(a.id) ?? this.spawnRig(a.id, tex, true, large ? 108 : 91, frame)
    const s = rig.sprite
    if (s.texture.key !== tex) s.setTexture(tex, frame)
    else if (+s.frame.name !== frame) s.setFrame(frame)
    const breathing = a.phase === 'idle' ? Math.sin((this.f.tick + a.id * 19) * 0.106) * 0.012 : 0
    const stride = a.phase === 'walk' ? -Math.abs(Math.sin(a.walk * 0.061)) * 0.024 : 0
    const knocked = a.phase === 'out' || a.phase === 'down'
    const roll = !hero && (a as Enemy).move === 'roll' && a.phase === 'strike'
    s.setScale(1.5, 1.5 * (1 + breathing + stride))
    s.setPosition(x, y)
      .setFlipX(a.dir < 0)
      .setDepth(a.y + (hero ? 0.15 : 0))
    let alpha = a.phase === 'out' ? Math.max(0, 1 - Math.max(0, a.age - 25) / 26) : 1
    if (a.immune && a.phase === 'rise') alpha = 0.68
    s.setAlpha(alpha)
    s.setAngle(
      knocked && a.z && a.age < 10 ? -a.dir * (a.age * 3) : roll ? Math.sin(a.age * 0.14) * a.dir * 9 : 0
    )
    rig.shadow
      .setPosition(x, Math.round(a.y) + 2)
      .setScale((knocked ? 1.4 : 1) - a.z / 520, 1 - a.z / 570)
      .setAlpha(alpha * Math.max(0.29, 0.89 - a.z * 0.002))
    if (rig.reflection) {
      const m = rig.reflection
      if (m.texture.key !== tex) m.setTexture(tex, frame)
      else if (+m.frame.name !== frame) m.setFrame(frame)
      m.setFlipX(a.dir < 0)
        .setPosition(x, a.y + 3 + a.z * 0.4)
        .setAlpha(alpha * 0.19)
    }
    const danger = a.phase === 'tell'
    rig.shine
      ?.setPosition(x, y - 83)
      .setDepth(a.y + 0.3)
      .setAlpha(a.flash > 0 ? (this.hooks.profile.flashing ? 0.88 : 0.24) : danger ? 0.25 : 0)
  }
  private redraw(elapsed: number) {
    const f = this.f,
      p = f.player
    this.vfx.camera(elapsed / 1000, f)
    this.map.draw(f.time, f.cam, !!f.active, this.hooks.profile.flashing, f.round)
    const since = Math.min(12, f.time - this.prev)
    this.prev = f.time
    this.actor(p, heroPose(f), 'hero' + f.tier)
    this.halo
      .setPosition(p.x, p.y - p.z - 69)
      .setDepth(p.y - 0.8)
      .setAlpha(f.active ? 0.76 : 0)
    for (const e of f.foes) this.actor(e, enemyPose(e), costume(f.stage, e.skin))
    for (const a of f.props) {
      if (!a.hp || a.x > f.cam + 1100 || a.x < f.cam - 142) continue
      const idx = a.variant * 2 + (a.hp === 1 ? 1 : 0)
      const rig =
        this.rigs.get(a.id) ??
        this.spawnRig(a.id, 'items', false, [76, 44, 71, 83, 29, 58, 61, 50, 97, 69, 45][a.variant], idx)
      rig.sprite
        .setFrame(idx)
        .setDepth(a.y)
        .setPosition(a.x + (a.flash ? Math.sin(f.tick * 2) * 4 : 0), a.y)
      rig.shadow.setPosition(a.x, a.y + 3)
    }
    for (const a of f.items) {
      const gun = a.kind === 'sidearm',
        frame = gun ? 22 : a.kind === 'med' ? 23 : 24
      const rig = this.rigs.get(a.id) ?? this.spawnRig(a.id, 'items', false, 50, frame)
      rig.sprite
        .setScale(gun ? 1.86 : 1.32)
        .setDepth(a.y + 1)
        .setPosition(a.x, a.y - 14 + Math.cos(f.time * 0.13) * 5)
      rig.shadow.setPosition(a.x, a.y)
      if (!rig.shine)
        rig.shine = this.add
          .image(a.x, a.y - 39, gun ? 'lamp1' : 'lamp0')
          .setScale(1.6)
          .setBlendMode(Phaser.BlendModes.ADD)
      rig.shine.setDepth(a.y).setAlpha(0.84 + Math.cos(f.time * 0.14) * 0.12)
    }
    for (const [id, r] of this.rigs) {
      if (
        id === 0 ||
        f.foes.some((o) => o.id === id) ||
        f.props.some((o) => o.id === id && o.hp) ||
        f.items.some((o) => o.id === id)
      )
        continue
      r.sprite.destroy()
      r.reflection?.destroy()
      r.shadow.destroy()
      r.shine?.destroy()
      this.rigs.delete(id)
    }
    for (const ghost of this.rack) {
      if (ghost.life <= 0) continue
      ghost.life = Math.max(0, ghost.life - since)
      ghost.sprite.setAlpha(ghost.life * 0.028).setVisible(ghost.life > 0)
    }
    this.vfx.draw(f, since)
    this.hooks.renderHud(f)
  }
  private advance(ms: number) {
    if (!this.live || !this.hooks.controls.enabled || this.f.mode !== 'fighting') return
    this.acc += ms
    while (this.acc >= FRAME - 0.00001) {
      const action = this.hooks.controls.sample()
      if (!this.hooks.controls.enabled) return
      this.f.step(action)
      this.process()
      this.acc -= FRAME
      if (!this.hooks.controls.enabled) this.acc = 0
      if (this.f.mode !== 'fighting' || !this.hooks.controls.enabled) break
    }
    this.redraw(ms)
    if (this.f.mode !== 'fighting') this.hooks.finish(this.f)
  }
  stepClock(ms: number) {
    this.advance(Math.min(1500, Math.max(0, ms)))
  }
  update(_: number, dt: number) {
    if (!this.manual) this.advance(Math.min(dt, 250))
  }
}
