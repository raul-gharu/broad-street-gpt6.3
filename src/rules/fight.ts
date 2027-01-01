import {
  BOTTOM,
  CREW,
  DISTRICTS,
  GUN_X,
  HERO,
  LOCKS,
  TOP,
  W,
  type Drop,
  type Foe,
  type Skin,
  type Boss,
} from './districts.ts'
import {
  DT,
  MOVES,
  TELLS,
  approach,
  clamp,
  contact,
  damage,
  dir,
  lane,
  route,
  sweep,
  tactic,
  tierFor,
  vossPhase,
  type Input,
  type Key,
  type Move,
  type Sign,
  type Tactic,
} from './combat.ts'
import type { Checkpoint } from './profile.ts'

export type Mode = 'fighting' | 'defeat' | 'clear'
export type Phase =
  | 'idle'
  | 'walk'
  | 'move'
  | 'jump'
  | 'hurt'
  | 'down'
  | 'rise'
  | 'dash'
  | 'tell'
  | 'strike'
  | 'out'
  | 'focus'
  | 'rest'
export type Location = { x: number; y: number }
export type Cue = {
  kind:
    | 'hit'
    | 'swing'
    | 'hurt'
    | 'shot'
    | 'break'
    | 'dash'
    | 'jump'
    | 'collect'
    | 'focus'
    | 'go'
    | 'spawn'
    | 'perfect'
    | 'land'
    | 'boss'
    | 'round'
    | 'clear'
    | 'defeat'
    | 'tell'
    | 'checkpoint'
    | 'counter'
    | 'slide'
    | 'muzzle'
  x: number
  y: number
  z: number
  dir: Sign
  power: number
  label: string
  crit: boolean
}
export type Prop = Location & { id: number; variant: number; hp: number; drop: Drop; flash: number }
export type Item = Location & { id: number; kind: Drop; born: number }
export type Bullet = Location & {
  id: number
  prev: number
  vx: number
  friendly: boolean
  power: number
  life: number
}
export type Actor = Location & {
  id: number
  skin: Skin
  hp: number
  max: number
  dir: Sign
  z: number
  vz: number
  vx: number
  phase: Phase
  age: number
  span: number
  immune: number
  flash: number
  walk: number
}
export type Enemy = Actor & {
  skin: Foe
  boss: boolean
  move: Tactic
  special: number
  cooldown: number
  side: Sign
  serial: number
  struck: number
  armoured: number
  offset: number
  wait: number
  aim: number
}
export function body(id: number, skin: Skin, x: number, y: number, hp: number): Actor {
  return {
    id,
    skin,
    x,
    y,
    hp,
    max: hp,
    dir: 1,
    z: 0,
    vz: 0,
    vx: 0,
    phase: 'idle',
    age: 0,
    span: 0,
    immune: 0,
    flash: 0,
    walk: 0,
  }
}
const switchTo = (a: Actor, phase: Phase, span = 0) => {
  a.phase = phase
  a.span = span
  a.age = 0
}
const playable = (e: Enemy) => e.hp > 0 && e.phase !== 'down' && e.phase !== 'rise' && !e.immune
const energyFor = (id: Move) => Math.round(MOVES[id].power * 0.32) + 2
export const EMPTY: Input = { x: 0, y: 0, pressed: [] }

/** All timers and action events live in the simulation, not sprite callbacks.
 * Floor Y sets lane and draw order. Z only changes height above the floor.
 */
export class Fight {
  readonly player = body(0, 'hero', 216, 423, HERO.maxHp)
  readonly foes: Enemy[] = []
  readonly props: Prop[] = []
  readonly items: Item[] = []
  readonly rounds: Bullet[] = []
  readonly events: Cue[] = []
  readonly district
  readonly stage: number
  tick = 0
  time = 0
  mode: Mode = 'fighting'
  cam = 0
  area = 0
  wave = 0
  locked = true
  punish = 0
  score = 0
  combo = 0
  bestChain = 0
  comboClock = 0
  focus = 0
  active = 0
  stains = 0
  ammo = 0
  pressure = 0
  label = ''
  lastTarget = 0
  targetClock = 0
  stop = 0
  hits = 0
  smashed = 0
  lastHit: Move | null = null
  move: Move | null = null
  nextLight = 0
  nextHeavy = 0
  chainClock = 0
  dashClock = 0
  dx = 0
  dy = 0
  jumped = false
  landing = 0
  flawless = true
  lastCheck: Checkpoint
  private gunPlaced = false
  private sequence = 10
  private nextWave = 0
  private seed: number
  private marked = new Set<number>()
  private buffered: { key: Key; expires: number; x: number; y: number }[] = []
  private attackYield = 0
  private outcome = 0
  private dodgeReward = false
  private targetId = 0
  private thrownBy = 0
  constructor(start: Checkpoint = { stage: 0, area: 0, score: 0, bestChain: 0 }) {
    this.stage = start.stage
    this.district = DISTRICTS[start.stage]
    this.area = start.area
    this.cam = LOCKS[this.area]
    this.player.x = this.cam + 216
    this.score = start.score
    this.bestChain = start.bestChain
    this.lastCheck = { ...start }
    this.seed = 917138 + start.stage * 777 + this.area
    for (const [variant, x, y, drop] of this.district.props) {
      if (x > this.cam) this.props.push({ id: this.sequence++, variant, x, y, drop, hp: 2, flash: 0 })
    }
    this.gunPlaced = this.area >= 2
    if (this.area === 2) {
      this.ammo = this.district.ammo
    }
    this.spawnWave()
  }
  get tier() {
    return tierFor(this.stains)
  }
  get boss() {
    return this.foes.find((e) => e.boss && e.hp > 0)
  }
  get finalZone() {
    return this.district.places.length - 1
  }
  get round() {
    const b = this.boss
    return b?.skin === 'voss' ? vossPhase(b.hp / b.max) : 1
  }
  get nextZone() {
    return this.locked ? this.area : this.area + 1
  }
  get go() {
    return !this.locked && this.area < this.finalZone && !this.outcome
  }
  get target() {
    return this.targetClock > 0 ? this.foes.find((e) => e.id === this.lastTarget) : undefined
  }
  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  private cue(kind: Cue['kind'], a: Location, power = 0, label = '', facing: Sign = 1, crit = false, z = 0) {
    this.events.push({ kind, x: a.x, y: a.y, z, power, label, dir: facing, crit })
  }
  private freeze(ticks: number) {
    this.stop = Math.max(this.stop, ticks)
  }
  private spawnWave() {
    const stageBoss = this.area === this.finalZone
    const batch: Foe[] = stageBoss ? [this.district.boss] : this.district.waves[this.area][this.wave]
    const initial = this.tick === 0 && this.area === 0 && this.stage === 0
    for (const [i, skin] of batch.entries()) {
      const spec = CREW[skin],
        long = skin === 'shooter'
      const left = !stageBoss && i > 0 && (i === 2 || (i === 1 && this.wave > 0 && !long))
      let x = left ? this.cam + 55 : this.cam + W - 59 - i * 94
      if (initial) x = this.cam + (i ? 818 : 600)
      if (stageBoss) x = this.cam + 721
      if (!initial && !stageBoss && Math.abs(x - this.player.x) < 140)
        x = this.cam + (x - this.cam > W / 2 ? 67 : W - 92)
      const y = stageBoss ? 411 : initial ? [414, 363][i] : [388, 458, 348, 437][i]
      const hp = spec.hp + (stageBoss ? 0 : Math.min(14, this.stage * 5))
      const foe: Enemy = {
        ...body(this.sequence++, skin, x, y, hp),
        skin,
        dir: dir(this.player.x - x),
        side: left ? -1 : 1,
        boss: stageBoss,
        move: 'jab',
        special: stageBoss ? 70 : 0,
        cooldown: initial ? 78 : 52 + i * 20,
        serial: 0,
        struck: 0,
        armoured: 0,
        offset: [-2, 25, -23, 12][i],
        wait: initial ? 25 + i * 32 : 12 + i * 15,
        aim: y,
      }
      this.foes.push(foe)
      this.cue(stageBoss ? 'boss' : 'spawn', foe, 0, spec.name)
    }
  }
  /** Called at 60 Hz, including the short impact holds. Inputs survive a hold. */
  step(input: Input = EMPTY) {
    if (this.mode !== 'fighting') return
    this.time++
    if (this.outcome > 0) {
      if (--this.outcome === 0) {
        this.mode = this.player.hp > 0 ? 'clear' : 'defeat'
        if (this.mode === 'clear') this.score += 2000 + this.player.hp * 10 + (this.flawless ? 2500 : 0)
        this.cue(this.mode, this.player)
      } else if (!this.stop) {
        for (const e of this.foes) this.bodyTick(e)
        this.bodyTick(this.player)
      }
      if (this.stop) this.stop--
      return
    }
    for (const key of input.pressed) {
      if (key === 'dodge' || key === 'focus') this.buffered = this.buffered.filter((q) => q.key === 'jump')
      if (this.buffered.length >= 3) this.buffered.shift()
      this.buffered.push({ key, expires: this.tick + 12, x: input.x, y: input.y })
    }
    if (this.stop > 0) {
      this.stop--
      return
    }
    this.tick++
    if (this.attackYield) this.attackYield--
    if (this.pressure > 0) this.pressure = Math.max(0, this.pressure - 0.015)
    if (this.comboClock > 0 && --this.comboClock === 0) this.combo = 0
    if (this.chainClock > 0 && --this.chainClock === 0) this.nextLight = this.nextHeavy = 0
    if (this.dashClock) this.dashClock--
    if (this.active) this.active--
    if (this.punish) this.punish--
    if (this.targetClock) this.targetClock--
    for (const prop of this.props) if (prop.flash) prop.flash--
    this.stepPlayer(input)
    for (const e of this.foes) this.stepEnemy(e)
    this.stepBullets()
    if (!this.outcome) {
      this.stepDrops()
      this.stepRoute()
    }
    for (let i = this.foes.length - 1; i >= 0; i--) {
      const e = this.foes[i]
      if (e.phase === 'out' && e.age > 53) this.foes.splice(i, 1)
    }
  }
  private bounds(a: Actor) {
    a.y = clamp(a.y, TOP, BOTTOM)
    a.x = clamp(a.x, this.cam + 45, this.cam + W - 45)
  }
  private bodyTick(a: Actor) {
    if (a.immune > 0) a.immune--
    if (a.flash > 0) a.flash--
    a.age++
    if (a.vx) {
      a.x += a.vx * DT
      a.vx *= 0.914
      if (Math.abs(a.vx) < 1) a.vx = 0
    }
    if (a.z > 0 || a.vz > 0) {
      a.z += a.vz * DT
      a.vz -= DT * 1420
      if (a.z <= 0) {
        a.z = a.vz = 0
        if (a === this.player) {
          this.jumped = false
          this.landing = 6
        }
        this.cue('land', a)
      }
    }
    this.bounds(a)
  }
  private stepRoute() {
    const p = this.player
    if (this.locked) {
      if (this.foes.some((e) => e.hp > 0)) return
      if (!this.nextWave) {
        this.nextWave = this.area === this.finalZone ? 1 : 39
        return
      }
      if (--this.nextWave > 0) return
      if (this.area === this.finalZone) {
        this.outcome = 67
        return
      }
      if (this.wave + 1 < this.district.waves[this.area].length) {
        this.wave++
        this.spawnWave()
        return
      }
      this.locked = false
      this.cue('go', p)
      return
    }
    const end = LOCKS[this.area + 1]
    const aim = clamp(p.x - 326, this.cam, end)
    this.cam += (aim - this.cam) * (1 - Math.exp(-13 * DT))
    if (this.cam > end - 0.9) this.cam = end
    if (!this.gunPlaced && p.x > GUN_X - 454) {
      this.gunPlaced = true
      this.items.push({ id: this.sequence++, x: GUN_X, y: 411, kind: 'sidearm', born: this.tick })
    }
    if (this.cam >= end && p.x > this.cam + 265) {
      this.area++
      this.locked = true
      this.wave = 0
      if (this.area >= 3) this.ammo = 0
      if (this.stage === 5 && (this.area === 3 || this.area === 5)) {
        const healed = Math.min(32, p.max - p.hp)
        p.hp += healed
        if (healed) this.cue('collect', p, healed, 'Second wind +' + healed)
      }
      this.lastCheck = { stage: this.stage, area: this.area, score: this.score, bestChain: this.bestChain }
      this.cue('checkpoint', p)
      this.spawnWave()
    }
  }
  private nearest(y: number, dist = 2000, angle = 0) {
    const p = this.player
    let best: Enemy | undefined,
      min = Infinity
    for (const e of this.foes) {
      if (!playable(e) || !lane(y, e.y, 50) || Math.abs(e.x - p.x) > dist) continue
      const dx = e.x - p.x,
        score = Math.abs(dx) + Math.abs(e.y - y) * 1.2 + (angle * dx < 0 ? 100 : 0)
      if (score < min) {
        best = e
        min = score
      }
    }
    return best
  }
  private stepPlayer(input: Input) {
    const p = this.player
    this.bodyTick(p)
    if (this.landing) this.landing--
    if (p.phase === 'out') return
    if (p.phase === 'hurt' || p.phase === 'down' || p.phase === 'rise' || p.phase === 'focus') {
      if (p.age < p.span) return
      if (p.phase === 'down') {
        switchTo(p, 'rise', 12)
        p.immune = 34
        return
      }
      switchTo(p, 'idle')
    }
    if (p.phase === 'dash') {
      if (p.age < p.span) {
        const speed = 850 * (1 - p.age / (p.span * 1.7))
        p.x += this.dx * speed * DT
        p.y += this.dy * speed * DT * 0.72
        this.bounds(p)
        if (p.age % 3 === 0) this.cue('slide', p)
        return
      }
      switchTo(p, 'idle')
    }
    this.buffered = this.buffered.filter((q) => q.expires >= this.tick)
    const focusIndex = this.buffered.findIndex((m) => m.key === 'focus')
    if (focusIndex !== -1) {
      this.buffered.splice(focusIndex, 1)
      if (this.focus >= 100 && !this.active) {
        this.active = 405
        this.focus = 0
        this.move = null
        p.immune = 39
        this.cue('focus', p)
        switchTo(p, 'focus', 13)
        this.freeze(5)
        return
      }
    }
    if (p.phase === 'move' && this.move) {
      const spec = MOVES[this.move]
      const a = p.age
      if (a <= spec.wind + 3 || this.move === 'flying') {
        let dist = spec.step / (this.move === 'flying' ? spec.total : spec.wind + 3)
        const target = this.foes.find((e) => e.id === this.targetId && playable(e))
        if (target && this.move !== 'flying')
          dist = Math.min(dist, Math.max(0, Math.abs(target.x - p.x) - 63))
        p.x += p.dir * dist
        this.bounds(p)
      }
      if (a >= spec.wind && a < spec.wind + spec.active) {
        if (this.move === 'shot') {
          if (a === spec.wind) this.shoot(p, true)
        } else {
          if (a === spec.wind && this.move === 'execute') this.cue('muzzle', p, 1, '', p.dir)
          this.connect(this.move)
        }
      }
      const cancel = a >= spec.wind + spec.active + Math.ceil(spec.recovery * 0.42)
      if (a < spec.total && !(cancel && this.buffered.length && this.buffered[0].key !== 'jump')) return
      this.move = null
      switchTo(p, 'idle')
    }
    // Tap for precise strings; an accessible hold repeats only once recovery ends.
    if (!this.buffered.length && input.held?.length) {
      const key = input.held.find((k) => k === 'light' || k === 'heavy' || k === 'fire')
      if (key) this.buffered.push({ key, x: input.x, y: input.y, expires: this.tick + 1 })
    }
    const next = this.buffered.shift()
    if (next) {
      const { key, x, y } = next
      if (key === 'dodge' && !this.dashClock && !p.z) {
        const length = Math.hypot(x, y)
        this.dx = length > 0.1 ? x / length : p.dir
        this.dy = length > 0.1 ? y / length : 0
        if (Math.abs(this.dx) > 0.3) p.dir = dir(this.dx)
        this.dodgeReward = false
        this.dashClock = 35
        p.immune = 14
        switchTo(p, 'dash', 17)
        this.cue('dash', p)
        return
      }
      if (key === 'jump' && !p.z) {
        p.vz = 580
        p.z = 1
        this.jumped = true
        switchTo(p, 'jump')
        this.cue('jump', p)
        return
      }
      if (key === 'light' || key === 'heavy' || key === 'fire') {
        const close = this.nearest(p.y, 90)
        const target = (key === 'heavy' && close) || this.nearest(p.y, key === 'fire' ? 820 : 175, x)
        const face = target ? dir(target.x - p.x) : Math.abs(x) > 0.2 ? dir(x) : p.dir
        const gap = target ? Math.abs(target.x - p.x) : Infinity
        const id = route(key, this.nextLight, this.nextHeavy, this.ammo, !!p.z, x * face, gap)
        p.dir = face
        this.targetId = target?.id ?? 0
        if (target && Math.abs(target.y - p.y) <= 49 && Math.abs(y) < 0.48) {
          p.y = approach(p.y, target.y, 14)
        }
        if (id === 'shot' || id === 'execute') {
          this.ammo--
        } else if (key === 'light') {
          this.nextLight = (this.nextLight + 1) % 4
          this.nextHeavy = 0
        } else {
          this.nextHeavy = (this.nextHeavy + 1) % 3
          this.nextLight = 0
        }
        if (id === 'throw') p.immune = 27
        this.marked.clear()
        this.move = id
        this.chainClock = 53
        switchTo(p, 'move', MOVES[id].total)
        this.cue('swing', p, MOVES[id].power, id, p.dir)
        return
      }
    }
    let x = input.x,
      y = input.y
    const len = Math.max(1, Math.hypot(x, y))
    x /= len
    y /= len
    const speed = (this.active ? 361 : 281) * DT
    p.x += x * speed
    p.y += y * speed * 0.66
    if (Math.abs(x) > 0.18) p.dir = dir(x)
    if (p.z > 0) {
      if (p.phase !== 'jump') switchTo(p, 'jump')
    } else if (Math.abs(x) + Math.abs(y) > 0.02) {
      if (p.phase !== 'walk') switchTo(p, 'walk')
      p.walk += Math.hypot(x, y * 0.75) * speed
    } else if (p.phase !== 'idle') switchTo(p, 'idle')
    if (this.active && this.tick % 4 === 0 && p.phase !== 'idle') this.cue('slide', p)
    this.bounds(p)
  }
  private connect(id: Move) {
    const p = this.player,
      m = MOVES[id]
    for (const e of this.foes) {
      if (!playable(e) || this.marked.has(e.id) || !contact(p.x, p.y, p.dir, e.x, e.y, id)) continue
      if (id === 'throw' && e.id !== this.targetId) continue
      this.marked.add(e.id)
      if (e.move === 'counter' && e.phase === 'strike' && id !== 'throw' && id !== 'execute') {
        this.cue('counter', e, 0, 'Riposte')
        this.take(e, 15, dir(p.x - e.x), true)
        e.cooldown = 73
        switchTo(e, 'rest', 29)
        return
      }
      this.hit(e, id)
    }
    for (const prop of this.props) {
      if (!prop.hp || this.marked.has(prop.id) || !contact(p.x, p.y, p.dir, prop.x, prop.y, id)) continue
      this.marked.add(prop.id)
      prop.hp = Math.max(0, prop.hp - (m.power >= 21 ? 2 : 1))
      prop.flash = 7
      this.cue('break', prop, prop.hp ? 1 : 2, '', p.dir, false, 36)
      if (!prop.hp) {
        this.smashed++
        this.score += 125
        this.items.push({ id: this.sequence++, kind: prop.drop, x: prop.x, y: prop.y, born: this.tick })
        this.freeze(2)
      }
    }
  }
  private hit(e: Enemy, id: Move) {
    const p = this.player,
      m = MOVES[id],
      facing = dir(e.x - p.x)
    const { power, critical } = damage(id, this.combo, !!this.active, this.punish ? 0 : this.rand())
    this.punish = 0
    const round = vossPhase(e.hp / e.max)
    e.hp = Math.max(0, e.hp - power)
    this.lastHit = id
    this.hits++
    this.lastTarget = e.id
    this.targetClock = 122
    this.pressure = clamp(this.pressure + 0.96, 0, 6)
    this.combo++
    this.bestChain = Math.max(this.bestChain, this.combo)
    this.comboClock = 141
    this.stains += Math.ceil(m.power / 5) + (critical ? 2 : 0)
    if (!this.active) this.focus = Math.min(100, this.focus + energyFor(id) + (this.combo >= 5 ? 3 : 0))
    this.score += power * (6 + Math.min(24, this.combo)) + (e.hp ? 0 : e.boss ? 3000 : 350)
    this.label = m.name
    e.flash = 5
    this.freeze(e.hp === 0 ? (e.boss ? 12 : 6) : m.stop + (critical ? 2 : 0))
    this.cue('hit', e, power, id, facing, critical, e.z + 79)
    if (e.skin === 'voss' && e.hp && vossPhase(e.hp / e.max) !== round) {
      const next = vossPhase(e.hp / e.max)
      this.cue('round', e, next, next === 2 ? 'No way back' : 'First light')
      // The break is not a hidden health refill. Both fighters have room to reset.
      e.vx = facing * 905
      e.immune = 36
      e.armoured = e.special = e.cooldown = 0
      e.move = 'jab'
      p.immune = Math.max(25, p.immune)
      p.vx = -facing * 445
      switchTo(e, 'rest', 42)
      return
    }
    if (!e.hp && e.boss) this.rounds.length = 0
    const throwHit = id === 'throw'
    if (throwHit) {
      e.x = p.x - p.dir * 57
      this.bounds(e)
      p.dir = dir(-p.dir)
      this.thrownBy = e.id
    }
    const guard = e.boss && (e.phase === 'tell' || e.phase === 'strike' || e.special < 18) && !throwHit
    if (guard && e.hp > 0 && e.armoured < 2) {
      e.armoured++
      return
    }
    const ko = e.hp <= 0,
      down = ko || (m.lift > 0 && (!e.boss || throwHit || critical))
    e.vx = (throwHit ? -facing : facing) * (ko ? 605 : m.push * 5.3) * (e.boss ? 0.58 : 1)
    if (down) {
      e.z = 1
      e.vz = ko ? 330 : m.lift
      switchTo(e, ko ? 'out' : 'down', e.boss ? 36 : 48)
      e.cooldown = 58
      e.armoured = 0
    } else {
      switchTo(e, 'hurt', e.boss ? 10 : 18)
      e.cooldown = e.boss ? 10 : 26
      if (e.boss && e.special < 11) e.special = 12
    }
  }
  private take(from: Location, power: number, direction: Sign, fall = false) {
    const p = this.player
    if (p.immune || p.phase === 'out') {
      if (p.phase === 'dash' && !this.dodgeReward) {
        this.dodgeReward = true
        this.focus = Math.min(100, this.focus + 15)
        this.punish = 90
        this.cue('perfect', p, 0, 'Slip! Next hit critical')
      }
      return
    }
    this.move = null
    this.pressure = 0
    this.combo = 0
    this.comboClock = 0
    this.nextLight = this.nextHeavy = 0
    this.stains += Math.ceil(power * 0.4)
    this.flawless = false
    p.hp = Math.max(0, p.hp - power)
    p.flash = 7
    p.immune = fall ? 51 : 36
    p.dir = dir(from.x - p.x)
    p.vx = direction * (fall ? 525 : 245)
    this.cue('hurt', p, power, '', direction, false, 71 + p.z)
    this.freeze(fall ? 4 : 2)
    if (fall || !p.hp) {
      p.z = 2
      p.vz = 272
    }
    switchTo(p, !p.hp ? 'out' : fall ? 'down' : 'hurt', fall ? 31 : 13)
    if (!p.hp) this.outcome = 73
  }
  private shoot(a: Actor, friendly: boolean) {
    const x = a.x + a.dir * 48
    this.rounds.push({
      id: this.sequence++,
      friendly,
      x,
      prev: x,
      y: a.y,
      vx: a.dir * (friendly ? 1190 : 556),
      life: 85,
      power: friendly ? 35 : 10,
    })
    this.cue('shot', a, friendly ? 1 : 0, '', a.dir, false, 84)
  }
  private stepBullets() {
    const p = this.player
    for (let i = this.rounds.length - 1; i >= 0; i--) {
      const r = this.rounds[i]
      r.prev = r.x
      r.x += r.vx * DT
      let done = --r.life <= 0 || r.x < this.cam - 25 || r.x > this.cam + W + 25
      if (r.friendly) {
        let target: Enemy | undefined
        for (const e of this.foes) {
          if (
            playable(e) &&
            lane(e.y, r.y, 26) &&
            sweep(r.prev, r.x, e.x, 27) &&
            (!target || Math.abs(e.x - r.prev) < Math.abs(target.x - r.prev))
          )
            target = e
        }
        if (target) {
          this.hit(target, 'shot')
          done = true
        }
      } else if (p.z < 49 && lane(r.y, p.y, 24) && sweep(r.prev, r.x, p.x, 24)) {
        this.take({ x: r.prev, y: r.y }, r.power, dir(r.vx))
        done = true
      }
      if (done) this.rounds.splice(i, 1)
    }
  }
  private stepDrops() {
    const p = this.player
    for (let i = this.items.length - 1; i >= 0; i--) {
      const a = this.items[i],
        sidearm = a.kind === 'sidearm'
      if (!sidearm && (this.tick - a.born < 12 || Math.abs(p.x - a.x) > 55 || !lane(a.y, p.y, 42))) continue
      if (sidearm && p.x < a.x - 35) continue
      if (sidearm) this.ammo = this.district.ammo
      else if (a.kind === 'med') p.hp = Math.min(HERO.maxHp, p.hp + 38)
      else this.score += 750
      this.cue('collect', a, 0, sidearm ? 'Sidearm  +' + this.ammo : a.kind === 'med' ? 'Health +38' : '+750')
      this.items.splice(i, 1)
    }
  }
  private stepEnemy(e: Enemy) {
    const p = this.player
    this.bodyTick(e)
    if (e.phase === 'out' || this.outcome) return
    if (e.cooldown) e.cooldown--
    if (e.special) e.special--
    if (e.wait) {
      e.wait--
      return
    }
    const gap = Math.abs(p.x - e.x),
      vertical = Math.abs(p.y - e.y)
    const spec = CREW[e.skin]
    if (e.phase === 'down' && e.id === this.thrownBy && e.age < 21) {
      for (const other of this.foes)
        if (e !== other && playable(other) && lane(other.y, e.y, 38) && Math.abs(other.x - e.x) < 47) {
          other.vx = e.vx * 0.55
          other.vz = 175
          other.z = 1
          switchTo(other, 'down', 36)
          this.thrownBy = 0
          this.cue('hit', other, 18, 'throw', dir(e.vx), false, 58)
          break
        }
    }
    if (['down', 'rise', 'hurt', 'rest'].includes(e.phase)) {
      if (e.age < e.span) return
      if (e.phase === 'down') {
        switchTo(e, 'rise', 13)
        return
      }
      switchTo(e, 'idle')
    }
    if (e.phase === 'tell') {
      if (e.age < e.span) return
      switchTo(e, 'strike', TELLS[e.move][2])
      e.struck = 0
      if (e.move === 'slam') this.cue('land', e, 5, 'Slam')
    }
    if (e.phase === 'strike') {
      this.offence(e, gap, vertical)
      if (e.age >= e.span) {
        switchTo(e, 'rest', e.boss ? 27 : 17)
        e.cooldown = e.boss ? 45 : e.skin === 'rush' ? 45 : 63
      }
      return
    }
    e.dir = dir(p.x - e.x)
    const ranged = e.skin === 'shooter'
    const busy = this.foes.filter((f) => f.phase === 'tell' || f.phase === 'strike').length
    const token = busy < (this.stage === 0 && this.area === 0 ? 1 : 2) && !this.attackYield
    const regular = ranged ? gap < 584 && vertical <= 18 : gap < spec.reach && vertical < 26
    // Tactical choices are committed for the full tell. Stagger the decision points.
    if ((this.tick + e.id) % 5 === 0 && token && e.cooldown === 0) {
      let select: Tactic | null = null
      if (e.boss && !e.special && gap < 516) {
        select = tactic(e.skin as Boss, {
          gap,
          vertical,
          hp: e.hp / e.max,
          pressure: this.pressure,
          previous: e.move,
          step: e.serial,
        })
        if (select === 'string' && gap > 180) select = 'burst'
        if (select === 'burst' && vertical > 36) select = null
        if (select) e.special = e.hp / e.max < 0.42 ? 112 : 155
      } else if (e.skin === 'wild' && gap < 229 && vertical < 34) select = 'lurch'
      else if (regular) select = ranged ? 'aim' : 'jab'
      if (select) {
        e.move = select
        e.serial++
        e.aim = e.y
        e.armoured = 0
        switchTo(e, 'tell', select === 'jab' ? spec.warn : TELLS[select][1])
        this.attackYield = 23
        this.cue('tell', e, e.boss ? 2 : ranged ? 1 : 0, TELLS[select][0], e.dir)
        return
      }
    }
    const away = dir(e.x - p.x)
    const cross =
      e.side !== away &&
      !e.boss &&
      !ranged &&
      this.foes.filter((f) => f.hp > 0).length > 1 &&
      gap > 69 &&
      p.x - this.cam > 166 &&
      p.x - this.cam < 794
    const standOff = ranged ? (gap < 122 ? 72 : 268) : token || e.boss ? spec.reach * 0.76 : spec.reach + 30
    const tx = clamp(p.x + (cross ? e.side : away) * standOff, this.cam + 47, this.cam + W - 47)
    const feint = e.skin === 'wild' && gap > 154
    const ty = clamp(
      p.y +
        (feint
          ? 56 * Math.sin(this.tick / 16 + e.id)
          : cross
            ? e.id % 2
              ? 68
              : -68
            : ranged
              ? 0
              : e.offset * 0.5),
      TOP,
      BOTTOM
    )
    const speed =
      spec.speed *
      DT *
      (feint ? ((this.tick + e.id * 13) % 45 < 13 ? 0.28 : 1.58) : e.boss && e.hp / e.max < 0.4 ? 1.25 : 1)
    const sx = e.x,
      sy = e.y
    e.x = approach(e.x, tx, speed)
    e.y = approach(e.y, ty, speed * 0.73)
    // Give a crowd room to turn without pushing a fighter out of the playable band.
    for (const other of this.foes) {
      if (other === e || other.hp <= 0 || other.phase === 'down') continue
      if (Math.abs(other.x - e.x) < 56 && Math.abs(other.y - e.y) < 30) {
        e.x += (e.x > other.x ? 1 : -1) * 0.69
        e.y += (e.y > other.y ? 1 : -1) * 0.72
      }
    }
    this.bounds(e)
    const travel = Math.hypot(e.x - sx, e.y - sy)
    e.walk += travel
    const phase = travel > 0.22 ? 'walk' : 'idle'
    if (e.phase !== phase) switchTo(e, phase)
  }
  private offence(e: Enemy, gap: number, v: number) {
    const spec = CREW[e.skin],
      a = e.age,
      p = this.player
    const strike = (
      bit: number,
      range: number,
      depth: number,
      power: number = spec.power,
      fall = false,
      height = 69
    ) => {
      if (e.struck & bit || Math.abs(p.x - e.x) > range || v > depth || p.z > height) return
      if ((p.x - e.x) * e.dir < -38 && e.move !== 'slam' && e.move !== 'bell') return
      e.struck |= bit
      this.take(e, power, e.move === 'slam' || e.move === 'bell' ? dir(p.x - e.x) : e.dir, fall)
    }
    switch (e.move) {
      case 'lurch':
        if (a < 7) e.x -= e.dir * 4
        if (a >= 10 && a < 22) {
          e.x += e.dir * 14
          strike(1, 81, 31, 11)
        }
        break
      case 'bell':
        if (a === 0 || a === 42) this.cue('land', e, 5, 'Bell')
        if (a < 7) strike(1, 143, 79, 15, false, 24)
        if (a >= 42 && a < 50) strike(2, 239, 110, 21, true, 26)
        break
      case 'scissor':
        if (a < 13) {
          e.x += e.dir * 17
          e.y = approach(e.y, p.y, 1.8)
          strike(1, 98, 34, 14)
        }
        if (a === 21) e.dir = dir(p.x - e.x)
        if (a >= 28 && a < 41) {
          e.x += e.dir * 13
          strike(2, 131, 36, 18, true)
        }
        if (a % 4 === 0) this.cue('slide', e)
        break
      case 'drive':
        if (a < 22) {
          e.x += e.dir * 19
          if (a % 3 === 0) this.cue('slide', e)
          strike(1, 92, 37, 20, true)
        }
        break
      case 'encore': {
        // Re-aim only between the three separate, readable lunges.
        const beat = Math.floor(a / 27),
          part = a % 27
        if (beat > 0 && part === 0) {
          e.dir = dir(p.x - e.x)
          e.aim = clamp(p.y, TOP, BOTTOM)
        }
        if (part < 10) e.y = approach(e.y, e.aim, 4)
        if (part >= 10 && part < 23) {
          e.x += e.dir * 17
          if (part % 3 === 0) this.cue('slide', e)
          strike(1 << beat, 110, 34, beat === 2 ? 23 : 13, beat === 2)
        }
        break
      }
      case 'jab':
        if (a < 6) {
          e.x += e.dir * (e.skin === 'rush' ? 5 : 2)
          strike(1, spec.reach + 13, 32, spec.power, e.skin === 'iron')
        }
        break
      case 'aim':
        if (a === 0) this.shoot(e, false)
        break
      case 'charge':
        if (a <= 34) {
          e.x += e.dir * 12
          strike(1, 84, 42, 23, true, 94)
        }
        break
      case 'slam':
        if (a < 8) strike(1, 181, 116, 24, true, 24)
        break
      case 'slash':
        if (a < 14) {
          e.x += e.dir * 23
          if (a % 2 === 0) this.cue('slide', e)
          strike(1, 88, 40, 18, true)
        }
        if (a === 16) e.dir = dir(p.x - e.x)
        if (a >= 19 && a < 25) {
          e.x += e.dir * 13
          strike(2, 96, 39, 14)
        }
        break
      case 'counter':
        break
      case 'burst':
        if (a === 0 || a === 10 || a === 20) this.shoot(e, false)
        break
      case 'roll':
        e.immune = 4
        e.x -= e.dir * 13.6
        if (a % 4 === 0) this.cue('slide', e)
        break
      case 'string':
        if (a === 16 || a === 30) e.dir = dir(p.x - e.x)
        if (a % 15 < 7) {
          e.x += e.dir * Math.min(gap * 0.062, 8)
          strike(1 << Math.floor(a / 15), 112, 36, a < 30 ? 12 : 18, a >= 30)
        }
        break
    }
    this.bounds(e)
  }
  snapshot() {
    const q = (n: number) => Math.round(n)
    const actor = (a: Actor) => ({
      id: a.id,
      skin: a.skin,
      x: q(a.x),
      y: q(a.y),
      height: q(a.z),
      direction: a.dir,
      hp: a.hp,
      max: a.max,
      phase: a.phase,
      age: a.age,
      duration: a.span,
      invincible: a.immune,
    })
    return {
      coordinates: 'World pixels, x right, y down (street depth), height up; time in 60Hz ticks',
      mode: this.mode,
      stage: this.stage,
      zones: this.district.places.length,
      round: this.round,
      punish: this.punish,
      area: this.area,
      wave: this.wave,
      tick: this.tick,
      stop: this.stop,
      at: this.district.places[this.area],
      camera: q(this.cam),
      go: this.go,
      score: this.score,
      combo: this.combo,
      focus: this.focus,
      focusTime: this.active,
      tier: this.tier,
      ammo: this.ammo,
      hits: this.hits,
      broken: this.smashed,
      player: { ...actor(this.player), move: this.move, last: this.lastHit, dashCooldown: this.dashClock },
      foes: this.foes.map((e) => ({ ...actor(e), intent: e.move, boss: e.boss })),
      pickups: this.items,
      bullets: this.rounds,
      props: this.props.filter((p) => p.hp && p.x >= this.cam - 30 && p.x < this.cam + W + 30),
    }
  }
}
