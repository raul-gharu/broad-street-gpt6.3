import test from 'node:test'
import assert from 'node:assert/strict'
import { MOVES, type Move } from '../src/rules/combat.ts'
import { choreography, poseAt } from '../src/view/poses.ts'
test('every hero clip shares its exact damage tick and end with the rules', () => {
  const contact: Record<Move, number> = {
    jab: 3,
    cross: 4,
    hook: 34,
    uppercut: 7,
    knee: 9,
    shin: 10,
    elbow: 44,
    high: 11,
    spin: 13,
    throw: 23,
    shot: 26,
    flying: 15,
    execute: 27,
  }
  for (const k of Object.keys(MOVES) as Move[]) {
    const clip = choreography[k],
      m = MOVES[k]
    assert.ok(clip.length >= 5)
    assert.ok(clip.every(([idx, t]) => idx >= 0 && idx < 48 && t > 0))
    assert.equal(poseAt(clip, m.wind), contact[k], k)
    assert.equal(
      clip.reduce((sum, [, t]) => sum + t, 0),
      m.total,
      k
    )
  }
})
