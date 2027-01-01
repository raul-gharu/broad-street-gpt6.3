import test from 'node:test'
import assert from 'node:assert/strict'
import { Fight, EMPTY } from '../src/rules/fight.ts'
import {
  contact,
  damage,
  lane,
  rankFor,
  route,
  sweep,
  tactic,
  tierFor,
  type Input,
  type Key,
} from '../src/rules/combat.ts'
import { DISTRICTS, LOCKS, BOTTOM, TOP, costume } from '../src/rules/districts.ts'
import { decode, fresh } from '../src/rules/profile.ts'
import { deadzone } from '../src/engine/control.ts'
function tap(f: Fight, k: Key, x = 0, y = 0) {
  f.step({ x, y, pressed: [k] })
}
function wait(f: Fight, n: number) {
  for (let i = 0; i < n; i++) f.step()
}
test('discipline, range and airborne routing', () => {
  assert.deepEqual(
    [0, 1, 2, 3].map((n) => route('light', n, 0, 0, false, 0, 96)),
    ['jab', 'cross', 'hook', 'uppercut']
  )
  assert.deepEqual(
    [0, 1, 2].map((n) => route('heavy', 0, n, 0, false, 0, 99)),
    ['shin', 'high', 'spin']
  )
  assert.equal(route('light', 2, 0, 0, false, 0, 67), 'elbow')
  assert.equal(route('heavy', 0, 0, 0, false, 0, 57), 'knee')
  assert.equal(route('light', 0, 0, 0, true, 0, 210), 'flying')
  assert.equal(route('fire', 0, 0, 1, false, 0, 80), 'execute')
  assert.equal(route('fire', 0, 0, 1, false, 0, 210), 'shot')
  assert.equal(route('fire', 0, 0, 0, false, 0, 210), 'shin')
})
test('back plus heavy throws the opponent behind the hero, facing either way', () => {
  for (const face of [-1, 1] as const) {
    const f = new Fight(),
      p = f.player,
      e = f.foes[0]
    p.dir = face
    e.x = p.x + face * 65
    e.y = p.y
    tap(f, 'heavy', -face)
    assert.equal(f.move, 'throw')
    wait(f, 12)
    assert.equal(e.phase, 'down')
    assert.ok((e.x - p.x) * face < 0)
    assert.equal(f.combo, 1)
  }
})
test('tolerance, facing and swept projectiles', () => {
  assert.ok(lane(322, 357))
  assert.ok(!lane(322, 358))
  assert.equal(contact(100, 400, 1, 195, 412, 'jab'), true)
  assert.equal(contact(100, 400, 1, 40, 412, 'jab'), false)
  assert.equal(contact(100, 400, 1, 160, 480, 'jab'), false)
  assert.ok(sweep(512, 440, 468, 2))
  assert.ok(!sweep(512, 440, 417, 2))
})
test('one impact per target, held pose during hit-stop, retained input', () => {
  const f = new Fight(),
    e = f.foes[0]
  e.x = f.player.x + 97
  e.y = f.player.y
  tap(f, 'heavy')
  wait(f, 5)
  assert.ok(f.stop > 0)
  const age = f.player.age
  const hp = e.hp
  tap(f, 'light')
  assert.equal(f.player.age, age)
  wait(f, 12)
  assert.equal(hp, e.hp)
  assert.equal(f.hits, 1)
  assert.equal(f.move, 'jab')
})
test('suit and Focus change on impact and return to clean on next stage', () => {
  assert.deepEqual([0, 15, 16, 44, 45, 85, 86, 400].map(tierFor), [0, 0, 1, 1, 2, 2, 3, 3])
  assert.ok(damage('high', 7, true, 0.3).power > damage('high', 7, false, 0.3).power * 2)
  const f = new Fight()
  tap(f, 'focus')
  assert.equal(f.active, 0)
  f.focus = 100
  tap(f, 'focus')
  assert.ok(f.active)
  assert.equal(f.focus, 0)
  wait(f, 418)
  assert.equal(f.active, 0)
  const n = new Fight({ stage: 1, area: 0, score: 44, bestChain: 7 })
  assert.equal(n.tier, 0)
  assert.equal(n.score, 44)
  assert.equal(rankFor(25), 'S+')
})
test('boss choices react to range and sustained pressure', () => {
  const close = { gap: 45, vertical: 6, hp: 0.37, pressure: 4, previous: 'jab' as const, step: 0 }
  const far = { ...close, gap: 370, pressure: 0 }
  assert.equal(tactic('ox', close), 'slam')
  assert.equal(tactic('ox', far), 'charge')
  assert.equal(tactic('razor', close), 'counter')
  assert.equal(tactic('razor', far), 'slash')
  assert.equal(tactic('king', far), 'burst')
  assert.equal(tactic('king', close), 'roll')
  assert.equal(tactic('king', { ...close, pressure: 0 }), 'string')
})
test('dodge, jump, lane limits and camera gate', () => {
  const f = new Fight()
  tap(f, 'dodge', 1, 0)
  assert.ok(f.player.immune)
  wait(f, 19)
  tap(f, 'jump')
  wait(f, 6)
  assert.ok(f.player.z > 20)
  tap(f, 'light')
  assert.equal(f.move, 'flying')
  for (let i = 0; i < 255; i++) f.step({ ...EMPTY, x: 1, y: 1 })
  assert.equal(f.cam, 0)
  assert.ok(f.player.y <= BOTTOM && f.player.y >= TOP)
  assert.deepEqual(deadzone({ x: 0.01, y: 0.09 }), { x: 0, y: 0 })
})
test('save schema: restore valid data; reject corrupt, future or impossible checkpoints', () => {
  const a = fresh()
  a.unlocked = 1
  a.checkpoint = { stage: 1, area: 2, bestChain: 6, score: 4532 }
  a.best = 7452
  assert.deepEqual(decode(JSON.stringify(a)), a)
  assert.equal(decode('{no').unlocked, 0)
  assert.deepEqual(decode('{"version":75}'), fresh())
  assert.equal(decode(JSON.stringify({ ...a, unlocked: 0 })).checkpoint, null)
})
test('KO is a distinct terminal state; replay starts at full health', () => {
  const f = new Fight()
  wait(f, 4800)
  assert.equal(f.mode, 'defeat')
  const freshFight = new Fight(f.lastCheck)
  assert.equal(freshFight.player.hp, freshFight.player.max)
})
// A deliberately simple policy uses the exact same intents as a person; no health edits.
export function choose(f: Fight): Input {
  const p = f.player,
    pressed: Key[] = [],
    held: Key[] = []
  let x = 0,
    y = 0
  const target = f.foes
    .filter((e) => e.hp > 0 && !['rise', 'down'].includes(e.phase))
    .sort((a, b) => Math.abs(p.x - a.x) - Math.abs(p.x - b.x))[0]
  if (f.go) {
    x = 1
    y = Math.abs(p.y - 410) > 6 ? Math.sign(410 - p.y) : 0
  } else if (target) {
    const gap = target.x - p.x,
      offset = target.y - p.y
    if (Math.abs(offset) > 12) y = Math.sign(offset)
    if (f.focus >= 100) pressed.push('focus')
    if (Math.abs(gap) > 85 && !f.ammo) x = Math.sign(gap)
    if (Math.abs(offset) < 38 && (f.ammo || Math.abs(gap) <= 124))
      held.push(f.ammo ? 'fire' : f.hits % 8 < 3 ? 'light' : 'heavy')
  }
  return { x, y, held, pressed }
}
test('old winners reach Erdington, mid-run checkpoints survive and finale saves validate by district', () => {
  const v1 = {
    version: 1,
    best: 103401,
    wins: 1,
    unlocked: 2,
    checkpoint: { stage: 1, area: 2, score: 701, bestChain: 7 },
  }
  const p = decode(JSON.stringify(v1))
  assert.equal(p.unlocked, 3)
  assert.equal(p.best, 103401)
  assert.deepEqual(p.checkpoint, v1.checkpoint)
  assert.equal(p.dialogue, true)
  const last = { ...v1, unlocked: 5, checkpoint: { ...v1.checkpoint, stage: 5, area: 5 }, dialogue: false }
  const q = decode(JSON.stringify(last))
  assert.equal(q.checkpoint?.area, 5)
  assert.equal(q.dialogue, false)
  assert.equal(
    decode(JSON.stringify({ ...last, checkpoint: { ...last.checkpoint, stage: 4 } })).checkpoint,
    null
  )
})
test('unique casts and every arena restart from a legal entrance', () => {
  assert.equal(DISTRICTS.length, 6)
  assert.equal(new Set(DISTRICTS.map((d) => d.boss)).size, 6)
  for (const [stage, d] of DISTRICTS.entries()) {
    assert.equal(d.places.length, d.waves.length)
    for (const [area] of d.places.entries()) {
      const f = new Fight({ stage, area, score: 61, bestChain: 3 })
      assert.equal(f.cam, LOCKS[area])
      assert.equal(f.foes.length > 0, true)
      assert.equal(f.ammo, area === 2 ? d.ammo : 0)
      assert.equal(!!f.boss, area === d.places.length - 1)
    }
  }
  assert.deepEqual(
    new Set(DISTRICTS[4].waves.flat(2).map((role) => costume(4, role))),
    new Set(['ember', 'jet', 'anchor', 'indigo'])
  )
})
test('signature patterns change with the Voss health phase', () => {
  const q = { gap: 175, vertical: 0, hp: 1, pressure: 0, previous: 'jab' as const, step: 0 }
  assert.equal(tactic('chime', q), 'bell')
  assert.equal(tactic('sable', q), 'scissor')
  assert.equal(tactic('voss', q), 'drive')
  assert.equal(tactic('voss', { ...q, hp: 0.5 }), 'scissor')
  assert.equal(tactic('voss', { ...q, hp: 0.2 }), 'encore')
})
for (const stage of DISTRICTS.keys())
  test('finish ' + DISTRICTS[stage].name + ' from spawn without state overrides', () => {
    const f = new Fight({ stage, area: 0, bestChain: 0, score: 0 })
    let used = false,
      focus = false,
      topTier = 0,
      boss = false
    const zones = new Set<number>(),
      rounds = new Set<number>()
    for (let i = 0; i < 60 * 160 && f.mode === 'fighting'; i++) {
      f.step(choose(f))
      zones.add(f.area)
      if (f.boss) rounds.add(f.round)
      if (f.lastHit === 'shot' || f.lastHit === 'execute') used = true
      if (f.active) focus = true
      if (f.boss) boss = true
      topTier = Math.max(f.tier, topTier)
      f.events.length = 0
    }
    assert.equal(f.mode, 'clear', JSON.stringify(f.snapshot()))
    assert.equal(f.cam, LOCKS[f.finalZone])
    assert.equal(zones.size, stage === 5 ? 6 : 4)
    if (stage === 5) assert.deepEqual([...rounds], [1, 2, 3])
    assert.ok(used && focus && boss)
    assert.equal(topTier, 3)
  })
