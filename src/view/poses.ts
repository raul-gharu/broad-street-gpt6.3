import { MOVES, type Move } from '../rules/combat'
import type { Fight, Enemy } from '../rules/fight'

// Sequence of [atlas index, duration in simulation ticks]. A frame changes only
// when the rules advance, so a clean hit freezes attacker and target together.
type Row = [number, number][]
export const choreography: Record<Move, Row> = {
  jab: [
    [32, 2],
    [33, 1],
    [3, 4],
    [33, 2],
    [32, 3],
    [0, 3],
  ],
  cross: [
    [1, 2],
    [2, 2],
    [4, 4],
    [12, 2],
    [35, 4],
    [32, 3],
  ],
  hook: [
    [2, 3],
    [5, 2],
    [34, 5],
    [8, 3],
    [35, 3],
    [1, 4],
  ],
  uppercut: [
    [36, 2],
    [6, 4],
    [7, 6],
    [35, 5],
    [47, 4],
    [32, 6],
  ],
  elbow: [
    [1, 2],
    [8, 2],
    [44, 6],
    [5, 3],
    [32, 4],
    [0, 3],
  ],
  knee: [
    [22, 3],
    [36, 2],
    [9, 6],
    [37, 3],
    [1, 4],
    [32, 5],
  ],
  shin: [
    [36, 2],
    [37, 3],
    [10, 6],
    [38, 2],
    [9, 3],
    [32, 6],
  ],
  high: [
    [36, 3],
    [39, 3],
    [11, 6],
    [38, 4],
    [37, 4],
    [32, 4],
  ],
  spin: [
    [40, 3],
    [12, 2],
    [41, 3],
    [13, 7],
    [40, 4],
    [35, 5],
    [0, 7],
  ],
  flying: [
    [14, 2],
    [42, 1],
    [15, 13],
    [42, 6],
    [14, 3],
    [43, 4],
  ],
  throw: [
    [22, 5],
    [36, 3],
    [23, 5],
    [6, 4],
    [31, 4],
    [1, 5],
    [0, 7],
  ],
  shot: [
    [24, 2],
    [25, 1],
    [26, 3],
    [25, 3],
    [24, 4],
    [0, 2],
  ],
  execute: [
    [24, 2],
    [22, 3],
    [27, 3],
    [26, 3],
    [25, 4],
    [24, 5],
    [0, 4],
  ],
}
export function poseAt(seq: Row, t: number) {
  for (const [pose, ticks] of seq) {
    if (t < ticks) return pose
    t -= ticks
  }
  return seq[seq.length - 1][0]
}
export function heroPose(f: Fight) {
  const p = f.player,
    t = p.age
  if (p.phase === 'move' && f.move) return poseAt(choreography[f.move], Math.min(t, MOVES[f.move].total - 1))
  if (p.phase === 'dash') return t < 4 ? 20 : t < 13 ? 21 : 43
  if (p.phase === 'jump') return p.vz > 155 ? 14 : p.vz > -235 ? 42 : 14
  if (p.phase === 'hurt') return t < 6 ? 28 : 45
  if (p.phase === 'down' || p.phase === 'out') return p.z > 2 || t < 10 ? 29 : 30
  if (p.phase === 'rise') return t < 7 ? 31 : 36
  if (p.phase === 'focus') return t < 2 ? 36 : 46
  if (f.landing > 1) return 43
  if (p.phase === 'walk') return [16, 19, 18, 17][Math.floor(p.walk / 26) % 4]
  if (f.ammo > 0) return 24
  return [0, 0, 32, 32, 1, 32][Math.floor(t / 10) % 6]
}
export function enemyPose(e: Enemy) {
  const t = e.age,
    ratio = e.age / Math.max(e.span, 1)
  switch (e.phase) {
    case 'walk':
      return [4, 5, 1, 11][Math.floor(e.walk / 24) % 4]
    case 'out':
    case 'down':
      return t < 5 ? 6 : t < 12 ? 14 : 7
    case 'hurt':
      return t < 7 ? 6 : 14
    case 'rise':
      return t < 6 ? 15 : 10
    case 'rest':
      return t < 7 ? 10 : 0
    case 'tell':
      if (e.move === 'charge') return 8
      if (e.move === 'slash') return 9
      if (e.move === 'roll') return 8
      if (e.move === 'string') return 10
      if (e.skin === 'ox' && e.move === 'jab') return 10
      return ratio < 0.34 ? 12 : 2
    case 'strike':
      if (e.move === 'bell') return t < 10 || (t >= 42 && t < 53) ? 3 : t < 29 ? 0 : 2
      if (e.move === 'scissor') return t < 13 || (t >= 28 && t < 41) ? 3 : t < 22 ? 1 : 2
      if (e.move === 'lurch') return t < 10 ? 8 : t < 23 ? 3 : 9
      if (e.move === 'encore') return t % 27 < 10 ? 2 : t % 27 < 23 ? 3 : 1
      if (e.move === 'drive') return t < 22 ? 3 : 4
      if (e.move === 'counter') return 2
      if (e.move === 'roll') return 8
      if (e.move === 'charge') return t < 35 ? 8 : 3
      if (e.move === 'burst') return t % 10 < 6 ? 2 : 12
      if (e.move === 'slash') return t < 13 ? 3 : t < 17 ? 9 : 8
      if (e.move === 'string') return [9, 0, 9, 1, 3, 3][Math.min(5, Math.floor(t / 8))]
      if (e.skin === 'ox' && e.move === 'jab') return t < 12 ? 9 : 0
      if (e.skin === 'king' && e.move === 'jab') return t < 11 ? 9 : 10
      return ratio < 0.43 ? 3 : ratio < 0.75 ? 13 : 10
  }
  return Math.floor(t / 17) % 2 ? 10 : 0
}
