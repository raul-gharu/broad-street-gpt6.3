import Phaser from 'phaser'
import { TELLS, clamp, MOVES } from '../rules/combat'
import type { Fight, Cue, Enemy } from '../rules/fight'
import type { Profile } from '../rules/profile'
import { BOTTOM, TOP } from '../rules/districts'

interface Burst {
  x: number
  y: number
  color: number
  dx: number
  dy: number
  life: number
  age: number
  style: number
}
const TAU = Math.PI * 2
const CYAN = 0x74faff,
  YELLOW = 0xffd740,
  RED = 0xff463c
export class Impacts {
  private trauma = 0
  private random = 65
  private sparks: Burst[] = []
  private back: Phaser.GameObjects.Graphics
  private front: Phaser.GameObjects.Graphics
  private paint: Phaser.GameObjects.Graphics
  private labels: Phaser.GameObjects.Text[] = []
  private labelsIndex = 0
  private mark: Phaser.GameObjects.Text[] = []
  private rings: { x: number; y: number; t: number; c: number }[] = []
  private flares: { x: number; y: number; t: number; dir: number }[] = []
  constructor(
    private scene: Phaser.Scene,
    private settings: Profile
  ) {
    this.paint = scene.add.graphics().setDepth(26)
    this.back = scene.add.graphics().setDepth(46)
    this.front = scene.add.graphics().setDepth(594)
    for (let i = 0; i < 12; i++) {
      const line = scene.add
        .text(0, 0, '', {
          fontFamily: 'Barlow, sans-serif',
          fontSize: i < 6 ? '17px' : '15px',
          fontStyle: '900',
          stroke: '#10121a',
          strokeThickness: 5,
          padding: { x: 5, y: 3 },
        })
        .setVisible(false)
        .setOrigin(0.5)
        .setDepth(654)
      if (i < 6) this.labels.push(line)
      else this.mark.push(line)
    }
  }
  private roll() {
    this.random = (this.random * 16807) % 2147483647
    return this.random / 2147483647
  }
  private pop(x: number, y: number, text: string, color: string) {
    const competing = this.labels.filter(
      (l) => l.visible && Math.abs(l.x - x) < 126 && Math.abs(l.y - y) < 37
    )
    for (const other of competing) {
      if (other.text === text.toUpperCase()) other.setVisible(false)
      else y = Math.min(y, other.y - 29)
    }
    const scroll = this.scene.cameras.main.scrollX
    x = clamp(x, scroll + 88, scroll + 872)
    const n = this.labels[this.labelsIndex++ % this.labels.length]
    n.setPosition(x, y)
      .setColor(color)
      .setText(text.toUpperCase())
      .setVisible(true)
      .setAlpha(1)
      .setData('age', 0)
  }
  private fragments(
    x: number,
    y: number,
    color: number,
    count: number,
    force: number,
    style: number,
    dir = 0
  ) {
    for (let i = 0; i < count; i++) {
      if (this.sparks.length >= 210) return
      const angle = this.roll() * TAU,
        v = (0.2 + this.roll() * 0.95) * force
      const dx = (Math.cos(angle) + dir * 0.42) * v,
        dy = Math.sin(angle) * v
      this.sparks.push({
        x,
        y,
        color,
        dx,
        dy: dy - (style === 2 ? 4 : 0),
        age: 0,
        life: 6 + this.roll() * (style === 2 ? 28 : 11),
        style,
      })
    }
  }
  on(e: Cue) {
    const x = e.x,
      y = e.y - e.z
    switch (e.kind) {
      case 'hit':
      case 'hurt': {
        const heavy = e.power >= 22 || e.crit
        const c = e.kind === 'hurt' ? RED : e.crit ? YELLOW : 0xff9854
        this.trauma = Math.min(1, this.trauma + (e.crit ? 0.8 : heavy ? 0.53 : 0.26))
        this.fragments(x, y, c, heavy ? 14 : 9, heavy ? 8 : 5, 1, e.dir)
        this.fragments(x, y, 0xfff4d3, heavy ? 12 : 6, heavy ? 10 : 7, 0, e.dir)
        if (e.crit) this.pop(x, y - 68, 'Critical', '#ffdd47')
        if (heavy) this.rings.push({ x, y, t: 0, c })
        // Faint shoe scuffs, rather than blood.
        for (let i = 0; i < (heavy ? 3 : 1); i++) {
          const px = x + (this.roll() - 0.5) * 75 + e.dir * 17,
            py = clamp(e.y + this.roll() * 14 - 8, TOP, BOTTOM)
          this.paint.fillStyle(0x141521, 0.38).fillEllipse(px, py, 9 + this.roll() * 14, 1 + this.roll() * 2)
        }
        break
      }
      case 'break':
        this.fragments(x, y, 0xc5956a, 12, 6, 2, e.dir)
        this.fragments(x, y, 0xfadd92, 6, 4, 1)
        this.trauma += 0.16
        break
      case 'muzzle':
      case 'shot':
        this.flares.push({
          x: x + e.dir * (e.power ? 77 : 72),
          y: e.y - (e.power ? 109 : 101),
          dir: e.dir,
          t: 0,
        })
        this.fragments(x, y - 24, 0xffc443, 2, 3.2, 2, -e.dir)
        this.trauma += 0.25
        break
      case 'focus':
        this.fragments(x, y - 55, YELLOW, 30, 8, 1)
        this.rings.push({ x, y: y - 65, t: 0, c: YELLOW })
        this.trauma = 0.74
        this.pop(x, y - 167, 'Focus', '#ffde52')
        break
      case 'collect':
      case 'counter':
      case 'perfect':
        this.pop(x, y - 104, e.label, e.kind === 'counter' ? '#ffa497' : '#fff3b2')
        this.fragments(x, y - 25, YELLOW, 12, 4, 1)
        break
      case 'land':
      case 'dash':
        this.fragments(x, y - 5, 0xd8dbd4, e.power ? 30 : 6, 4, 0)
        if (e.power) {
          this.rings.push({ x, y, t: -8, c: RED })
          this.trauma = 0.85
        }
        break
    }
  }
  camera(dt: number, f: Fight) {
    this.trauma = clamp(this.trauma - dt * 3.9, 0, 1)
    const s = this.settings.shake ? this.trauma * this.trauma * 7 : 0
    this.scene.cameras.main.setScroll(
      Math.round(f.cam + (this.roll() - 0.5) * s * 2),
      Math.round((this.roll() - 0.5) * s * 1.12)
    )
  }
  private warning(e: Enemy, index: number) {
    const g = this.front,
      b = this.back
    const x = e.x,
      y = e.y,
      d = e.dir,
      z = e.boss ? 189 : 160
    const t = e.phase === 'tell' ? e.age / e.span : 1
    const tint = e.move === 'counter' ? CYAN : RED
    const label = this.mark[index]
    const special = e.move !== 'jab'
    if (label) {
      label
        .setPosition(
          clamp(x, this.scene.cameras.main.scrollX + 66, this.scene.cameras.main.scrollX + 894),
          y - z
        )
        .setVisible(true)
        .setColor(tint === CYAN ? '#99ffff' : '#fff5c6')
        .setText(special ? TELLS[e.move][0].toUpperCase() : '!')
    }
    if (e.move === 'aim' || e.move === 'burst') {
      const target = x + d * 748
      g.lineStyle(1 + 2 * t, tint, 0.34 + 0.42 * t).lineBetween(x + d * 55, y - 98, target, y - 98)
      b.lineStyle(2, tint, 0.72).lineBetween(x, y, target, y)
      b.fillStyle(tint, 0.11).fillRect(d > 0 ? x : target, y - 24, 748, 48)
    }
    if (['charge', 'slash', 'drive', 'scissor', 'encore', 'lurch'].includes(e.move)) {
      const dist =
        e.move === 'charge' || e.move === 'drive'
          ? 490
          : e.move === 'lurch'
            ? 232
            : e.move === 'encore' || e.move === 'scissor'
              ? 325
              : 398
      const left = d > 0 ? x : x - dist
      b.fillStyle(RED, 0.16 + t * 0.13).fillRect(left, y - 38, dist, 76)
      b.lineStyle(2, 0xffb649, 0.9).strokeRect(left, y - 38, dist, 76)
      for (let j = 1; j * 59 < dist - 43; j++) {
        const tail = x + d * (j * 59 + t * 34)
        b.lineStyle(3, 0xffdb7b, 0.66)
          .lineBetween(tail, y - 13, tail + d * 13, y)
          .lineBetween(tail + d * 13, y, tail, y + 13)
      }
    }
    if (e.move === 'slam') {
      b.fillStyle(tint, 0.15 + t * 0.16).fillEllipse(x, y, 368, 209)
      b.lineStyle(2, 0xffbf66, 0.94).strokeEllipse(x, y, 368, 209)
      b.lineStyle(3, RED, 0.95).strokeEllipse(x, y, 368 * t, 209 * t)
    }
    if (e.move === 'bell') {
      b.fillStyle(tint, 0.12).fillEllipse(x, y, 286, 158)
      b.lineStyle(3, 0xffc150, 0.92).strokeEllipse(x, y, 286 * t, 158 * t)
      b.lineStyle(2, RED, 0.94).strokeEllipse(x, y, 478, 220)
    }
    // Last few ticks of the tell: a four-point flare, with no screen flash.
    if (t > 0.73 && e.phase === 'tell') {
      const u = x + e.dir * 46,
        v = y - z + 39,
        size = (t - 0.73) * 48 + 4
      g.fillStyle(0xffedac, 0.95)
        .fillTriangle(u - size, v, u + size, v, u, v - size * 0.26)
        .fillTriangle(u - size, v, u + size, v, u, v + size * 0.26)
        .fillTriangle(u, v - size, u, v + size, u - size * 0.23, v)
        .fillTriangle(u, v - size, u, v + size, u + size * 0.23, v)
    }
    if (e.move === 'counter') {
      g.lineStyle(4, CYAN, 0.95)
        .lineBetween(x - 19, y - 101, x + 19, y - 135)
        .lineBetween(x - 19, y - 135, x + 19, y - 101)
    }
    const w = special ? 76 : 34
    g.fillStyle(0x1e0e18, 0.92).fillRect(x - w / 2 - 1, y - z + 11, w + 2, 6)
    g.fillStyle(tint, 1).fillRect(x - w / 2, y - z + 12, w * t, 4)
  }
  draw(f: Fight, advance: number) {
    const g = this.front.clear()
    this.back.clear()
    this.mark.forEach((m) => m.setVisible(false))
    let idx = 0
    for (const e of f.foes) {
      if (e.hp === 0) continue
      if (e.phase === 'strike' && e.move === 'bell' && e.age < 43) {
        const t = e.age / 42
        this.back.lineStyle(3, 0xffffbe, 0.95).strokeEllipse(e.x, e.y, 478 * t, 220 * t)
        this.back.lineStyle(3, RED, 0.85).strokeEllipse(e.x, e.y, 478, 220)
      }
      if (e.phase === 'strike' && e.move === 'encore' && e.age % 27 < 10)
        this.back.lineStyle(5, 0xff6222, 0.76).lineBetween(e.x, e.aim, e.x + e.dir * 324, e.aim)
      if (e.phase === 'tell' || (e.phase === 'strike' && e.move === 'counter')) this.warning(e, idx++)
      if (!e.boss && e.hp < e.max && e.phase !== 'tell' && e.phase !== 'down') {
        g.fillStyle(0x070b18, 0.87).fillRect(e.x - 25, e.y - 153, 50, 6)
        g.fillStyle(0xff6757, 1).fillRect(e.x - 24, e.y - 152, (48 * e.hp) / e.max, 4)
      }
    }
    for (const r of f.rounds) {
      const y = r.y - 88
      g.lineStyle(5, r.friendly ? 0xfab222 : 0xff1511, 0.77).lineBetween(
        r.x - Math.sign(r.vx) * 36,
        y,
        r.x,
        y
      )
      g.lineStyle(2, 0xfff8d1, 1).lineBetween(r.x - Math.sign(r.vx) * 24, y, r.x, y)
    }
    const p = f.player
    if (
      f.move &&
      p.phase === 'move' &&
      ['spin', 'high', 'uppercut', 'fly', 'flying', 'hook'].includes(f.move)
    ) {
      const m = MOVES[f.move],
        t = (p.age - m.wind) / m.active
      if (t >= 0 && t < 0.85) {
        const rad = f.move === 'hook' ? 73 : 98
        for (let j = 0; j < 13; j++) {
          const a = (j / 12) * 1.9 - 0.99 - t * 0.36
          const fx = p.x + Math.cos(a) * rad * p.dir
          const fy = p.y - p.z - 82 + Math.sin(a) * (f.move === 'spin' ? 37 : 78)
          g.lineStyle(1 + j * 0.28, f.active ? YELLOW : 0xfff4d6, (1 - t) * 0.82).lineBetween(
            fx,
            fy,
            p.x + Math.cos(a + 0.17) * rad * p.dir,
            p.y - p.z - 82 + Math.sin(a + 0.17) * (f.move === 'spin' ? 37 : 78)
          )
        }
      }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const a = this.sparks[i]
      a.age += advance
      if (a.age >= a.life) {
        this.sparks.splice(i, 1)
        continue
      }
      a.x += a.dx * advance
      a.y += a.dy * advance
      if (a.style === 2) a.dy += advance * 0.39
      const t = 1 - a.age / a.life
      if (a.style === 1)
        g.lineStyle(Math.max(1, 3 * t), a.color, t).lineBetween(
          a.x,
          a.y,
          a.x + a.dx * t * 3,
          a.y + a.dy * t * 3
        )
      else g.fillStyle(a.color, t).fillRect(Math.floor(a.x), Math.floor(a.y), a.style === 2 ? 7 : 3, 3)
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]
      r.t += advance
      if (r.t > 10) {
        this.rings.splice(i, 1)
        continue
      }
      const u = (r.t + 8) / 18
      g.lineStyle(4 * (1 - u) + 1, r.c, 0.92 * (1 - u)).strokeEllipse(r.x, r.y, 150 * u, 118 * u)
    }
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const r = this.flares[i]
      r.t += advance
      if (r.t > 5) {
        this.flares.splice(i, 1)
        continue
      }
      const v = this.settings.flashing ? 1 : 0.45
      g.fillStyle(YELLOW, 0.82 * v).fillTriangle(r.x, r.y - 13, r.x + r.dir * 47, r.y, r.x, r.y + 13)
      g.fillStyle(0xfffefa, v).fillTriangle(r.x, r.y - 7, r.x + r.dir * 30, r.y + 1, r.x, r.y + 7)
    }
    for (const l of this.labels) {
      if (!l.visible) continue
      const age = l.getData('age') + advance
      l.setData('age', age)
      if (age >= 52) {
        l.setVisible(false)
        continue
      }
      l.y -= advance * (1 - age / 55) * 1.25
      l.setAlpha(Math.min(1, (52 - age) / 12))
    }
  }
}
