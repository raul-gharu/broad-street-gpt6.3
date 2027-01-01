import { HERO, type Boss } from './districts.ts'
export const DT = 1 / 60,
  FRAME = DT * 1000
export type Key = 'light' | 'heavy' | 'jump' | 'dodge' | 'fire' | 'focus'
export type Input = { x: number; y: number; pressed: Key[]; held?: Key[] }
export type Sign = 1 | -1
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const dir = (v: number): Sign => (v < 0 ? -1 : 1)
export const lane = (a: number, b: number, width = 35) => Math.abs(a - b) <= width
export const sweep = (from: number, to: number, x: number, radius: number) =>
  Math.min(from, to) <= x + radius && Math.max(from, to) >= x - radius
export const tierFor = (intensity: number) =>
  HERO.tiers.reduce((t, min, idx) => (intensity >= min ? idx : t), 0)
export const rankFor = (c: number) => (c >= 24 ? 'S+' : c >= 16 ? 'S' : c >= 10 ? 'A' : c >= 5 ? 'B' : 'C')
export type Style = 'Kickboxing' | 'Muay Thai' | 'Taekwondo' | 'Gun-fu'
const move = (
  name: string,
  style: Style,
  wind: number,
  active: number,
  recovery: number,
  power: number,
  range: number,
  step: number,
  push: number,
  lift: number,
  stop: number,
  lane = 35
) => ({
  name,
  style,
  wind,
  active,
  recovery,
  total: wind + active + recovery,
  power,
  range,
  step,
  push,
  lift,
  stop,
  lane,
})
export const MOVES = {
  jab: move('Jab', 'Kickboxing', 3, 4, 8, 13, 99, 13, 5, 0, 1),
  cross: move('Cross', 'Kickboxing', 4, 4, 9, 15, 106, 17, 6, 0, 1),
  hook: move('Hook', 'Kickboxing', 5, 5, 10, 19, 107, 18, 12, 0, 2, 40),
  uppercut: move('Uppercut', 'Kickboxing', 6, 6, 15, 27, 104, 22, 122, 460, 3, 42),
  elbow: move('Step elbow', 'Muay Thai', 4, 6, 10, 23, 95, 16, 12, 0, 3, 40),
  knee: move('Clinch knee', 'Muay Thai', 5, 6, 12, 24, 91, 10, 6, 0, 3, 40),
  shin: move('Low kick', 'Muay Thai', 5, 6, 11, 18, 117, 19, 8, 0, 2),
  throw: move('Clinch throw', 'Muay Thai', 8, 5, 20, 38, 92, 4, 242, 380, 3, 42),
  high: move('Roundhouse', 'Taekwondo', 6, 6, 12, 25, 130, 19, 27, 0, 3, 40),
  spin: move('Spinning back kick', 'Taekwondo', 8, 7, 16, 33, 147, 28, 188, 315, 3, 45),
  flying: move('Flying kick', 'Taekwondo', 3, 19, 7, 32, 133, 98, 193, 300, 3, 44),
  shot: move('Sidearm', 'Gun-fu', 3, 3, 9, 35, 800, 0, 21, 0, 2, 23),
  execute: move('Point blank', 'Gun-fu', 5, 6, 13, 60, 114, 16, 202, 340, 4, 40),
}
export type Move = keyof typeof MOVES
export const LIGHT: Move[] = ['jab', 'cross', 'hook', 'uppercut']
export const HEAVY: Move[] = ['shin', 'high', 'spin']

/** Back is measured against the opponent, not an already flipped sprite. */
export function route(
  key: 'light' | 'heavy' | 'fire',
  light: number,
  heavy: number,
  ammo: number,
  up: boolean,
  forward: number,
  distance: number
): Move {
  if (key === 'fire' && ammo) return distance <= 93 ? 'execute' : 'shot'
  if (up) return 'flying'
  if (key === 'light') return light === 2 && distance <= 81 ? 'elbow' : LIGHT[light % 4]
  if (forward < -0.3 && distance <= 90) return 'throw'
  if (!heavy && distance <= 72) return 'knee'
  return HEAVY[heavy % 3]
}
export function contact(x: number, y: number, facing: Sign, tx: number, ty: number, id: Move) {
  const dx = (tx - x) * facing,
    m = MOVES[id]
  return lane(y, ty, m.lane) && dx >= (id === 'spin' ? -92 : -18) && dx <= m.range
}
export function damage(id: Move, chain: number, focused: boolean, roll: number) {
  const critical = roll < (focused ? 0.44 : 0.055)
  const power = Math.round(
    MOVES[id].power * (1 + Math.min(chain, 16) * 0.017) * (focused ? 1.42 : 1) * (critical ? 1.6 : 1)
  )
  return { critical, power }
}
export type Tactic =
  | 'jab'
  | 'aim'
  | 'charge'
  | 'slam'
  | 'slash'
  | 'counter'
  | 'burst'
  | 'roll'
  | 'string'
  | 'lurch'
  | 'bell'
  | 'scissor'
  | 'drive'
  | 'encore'

export const vossPhase = (ratio: number) => (ratio > 2 / 3 ? 1 : ratio > 1 / 3 ? 2 : 3)
export type Intel = {
  gap: number
  vertical: number
  hp: number
  pressure: number
  previous: Tactic
  step: number
}
/** Utility is scored once, before the tell. It cannot change inside a wind-up. */
export function tactic(boss: Boss, s: Intel): Tactic {
  if (boss === 'chime') return s.gap > 224 || s.previous === 'bell' ? 'charge' : 'bell'
  if (boss === 'sable')
    return s.pressure > 2 && s.gap < 132 && s.previous !== 'counter' ? 'counter' : 'scissor'
  if (boss === 'voss') {
    const phase = vossPhase(s.hp)
    if (phase === 3 && s.previous !== 'encore') return 'encore'
    if (phase >= 2 && s.previous !== 'scissor' && s.gap < 265) return 'scissor'
    return s.gap < 146 && s.pressure > 2 && s.previous !== 'counter' ? 'counter' : 'drive'
  }
  const close = clamp(1 - s.gap / 260, 0, 1),
    clear = clamp(1 - s.vertical / 75, 0, 1)
  const urgent = 1 - s.hp,
    push = clamp(s.pressure / 4, 0, 1)
  const choices: [Tactic, number][] =
    boss === 'ox'
      ? [
          ['slam', close * 2.1 + push * 0.5],
          ['charge', 0.35 + (1 - close) * 1.2 + clear * 0.25],
        ]
      : boss === 'razor'
        ? [
            ['counter', close * (0.6 + push * 1.5) + urgent * 0.23],
            ['slash', 0.55 + (1 - close) * 0.9 + clear * 0.15],
          ]
        : [
            ['roll', (close > 0.43 ? 1 : 0) * (0.25 + push + urgent * 0.5)],
            ['burst', 0.25 + (1 - close) * 1.3 + clear * 0.2],
            ['string', close * 1.65 + urgent * 0.22],
          ]
  const score = ([id, value]: [Tactic, number]) => value * (id === s.previous ? 0.25 : 1)
  return choices.sort((a, b) => score(b) - score(a))[0][0]
}
export const TELLS: Record<Tactic, [string, number, number]> = {
  jab: ['Strike', 32, 18],
  aim: ['Aim', 50, 24],
  charge: ['Bull rush', 46, 43],
  slam: ['Ground slam', 53, 36],
  slash: ['Cross cut', 37, 28],
  counter: ['Counter', 28, 58],
  burst: ['Triple burst', 51, 37],
  roll: ['Slip away', 28, 22],
  string: ['Three-piece', 32, 46],
  lurch: ['Feint', 33, 31],
  bell: ['Double toll', 52, 68],
  scissor: ['Switchback', 39, 48],
  drive: ['Overdrive', 40, 34],
  encore: ['Last word', 48, 81],
}
export function approach(v: number, target: number, by: number) {
  return v + clamp(target - v, -by, by)
}
