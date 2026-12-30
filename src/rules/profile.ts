export type Checkpoint = { stage: number; area: number; score: number; bestChain: number }
export type Profile = {
  version: 1
  unlocked: number
  best: number
  wins: number
  checkpoint: Checkpoint | null
  mute: boolean
  shake: boolean
  flashing: boolean
  touch: 'Auto' | 'On' | 'Off'
  music: number
  effects: number
}
export const fresh = (reduce = false): Profile => ({
  version: 1,
  unlocked: 0,
  best: 0,
  wins: 0,
  checkpoint: null,
  mute: false,
  shake: !reduce,
  flashing: !reduce,
  touch: 'Auto',
  music: 60,
  effects: 80,
})
const int = (x: unknown, max = 999999999): x is number =>
  Number.isInteger(x) && Number(x) >= 0 && Number(x) <= max
export function decode(value: string | null, reduce = false): Profile {
  const base = fresh(reduce)
  if (!value) return base
  try {
    const v = JSON.parse(value)
    if (v.version !== 1) return base
    if (int(v.unlocked, 2)) base.unlocked = v.unlocked
    if (int(v.best)) base.best = v.best
    if (int(v.wins)) base.wins = v.wins
    const q = v.checkpoint
    if (q && int(q.stage, base.unlocked) && int(q.area, 3) && int(q.score) && int(q.bestChain)) {
      base.checkpoint = { stage: q.stage, area: q.area, score: q.score, bestChain: q.bestChain }
    }
    for (const key of ['music', 'effects'] as const) if (int(v[key], 100)) base[key] = v[key]
    for (const key of ['mute', 'shake', 'flashing'] as const)
      if (typeof v[key] === 'boolean') base[key] = v[key]
    if (['Auto', 'On', 'Off'].includes(v.touch)) base.touch = v.touch
  } catch {
    /* A corrupt record must not lock the title screen. */
  }
  return base
}
const id = 'broad-street.63:profile'
export function loadProfile(): Profile {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (import.meta.env.MODE !== 'embedded') {
    try {
      return decode(window.localStorage.getItem(id), reduce)
    } catch {
      /* private window */
    }
  }
  return fresh(reduce)
}
export function save(profile: Profile) {
  if (import.meta.env.MODE !== 'embedded') {
    try {
      window.localStorage.setItem(id, JSON.stringify(profile))
    } catch {
      /* keep the active session */
    }
  }
}
