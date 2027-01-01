import { CREW, HERO } from '../rules/districts'
import { MOVES, rankFor } from '../rules/combat'
import type { Fight } from '../rules/fight'
import { script } from '../rules/script'

export function el<T extends HTMLElement = HTMLElement>(selector: string) {
  return document.querySelector<T>(selector)!
}
export function six(n: number) {
  return Math.floor(n).toString().padStart(6, '0')
}
const set = (item: HTMLElement, text: string) => {
  if (item.textContent !== text) item.textContent = text
}
const fill = (item: HTMLElement, n: number) => {
  const k = 'scaleX(' + n.toFixed(3) + ')'
  if (item.style.transform !== k) item.style.transform = k
}
export class Hud {
  private tier = -1
  private chain = -1
  private area = -1
  private until = 0
  private title = el('#banner')
  private heading = el('#banner strong')
  private small = el('#banner small')
  private combo = el('#combo')
  private count = el('#combo strong')
  private rank = el('#combo b')
  private tag = el('#combo small')
  private score = el('#points')
  private hp = el('#health')
  private focus = el('#focus')
  private meter = el('#meter')
  private percentage = el('#energy')
  private ready = el('[data-hit=focus]')
  private fire = el('[data-hit=fire]')
  private ammo = el('#ammo')
  private enemy = el('#rival')
  private opponent = el('#rival-name')
  private guard = el('#rival i')
  private boss = el('#boss')
  private bossBar = el('#boss i')
  private go = el('#go')
  constructor(
    f: Fight,
    private story = true
  ) {
    el('#sector').replaceChildren(...f.district.places.map(() => document.createElement('i')))
    el('#district-label').textContent = f.district.name
    el<HTMLImageElement>('#boss-face').src = './assets/faces/' + f.district.boss + '.png'
    el('#boss strong').textContent = CREW[f.district.boss].name
    this.render(f)
  }
  banner(f: Fight, name: string, note: string, duration = 96) {
    this.until = f.time + duration
    set(this.heading, name)
    set(this.small, note)
    this.title.hidden = false
    el('.reader').textContent = name + '. ' + note
  }
  render(f: Fight) {
    if (f.tier !== this.tier) {
      this.tier = f.tier
      el<HTMLImageElement>('#portrait').src = './assets/faces/hero' + f.tier + '.png'
      set(el('#tier'), 'T' + f.tier)
      el('#tier').classList.toggle('clean', !f.tier)
    }
    if (this.area !== f.area) {
      this.area = f.area
      document.querySelectorAll('#sector i').forEach((node, i) => node.classList.toggle('done', i <= f.area))
      if (f.area === 0)
        this.banner(
          f,
          f.district.name,
          this.story ? script[f.district.boss].lead : 'Stage 0' + (f.stage + 1) + '  /  ' + f.district.time,
          150
        )
      else if (f.area === f.finalZone)
        this.banner(f, CREW[f.district.boss].name, 'Boss  /  ' + f.district.places[f.area], 90)
      else if (f.area === 2) this.banner(f, f.district.places[2], 'Armed wave  /  Sidearm ready', 85)
      else this.banner(f, f.district.places[f.area], 'Stage 0' + (f.stage + 1), 65)
    }
    this.title.hidden =
      f.time > this.until || f.foes.some((e) => e.phase === 'tell') || f.player.phase === 'hurt'
    this.go.hidden = !f.go
    set(this.score, six(f.score))
    fill(this.hp, f.player.hp / HERO.maxHp)
    const status = f.active ? 'active' : f.focus === 100 ? 'ready' : 'normal'
    if (this.meter.dataset.status !== status) {
      this.meter.dataset.status = status
      this.ready.classList.toggle('ready', status === 'ready')
    }
    set(
      this.percentage,
      f.active ? (f.active / 60).toFixed(1) + 's' : f.focus === 100 ? 'READY' : f.focus + '%'
    )
    fill(this.focus, f.active ? f.active / 405 : f.focus / 100)
    this.ammo.hidden = !(f.ammo || (f.area === 2 && f.locked))
    if (!this.ammo.hidden) set(this.ammo, f.ammo ? '9mm  /  ' + String(f.ammo).padStart(2, '0') : 'Empty')
    this.fire.classList.toggle('empty', !f.ammo)
    const boss = f.boss
    this.boss.hidden = !boss
    if (boss) {
      fill(this.bossBar, boss.hp / boss.max)
      this.boss.classList.toggle('last', boss.skin === 'voss')
      set(el('#boss span'), boss.skin === 'voss' ? 'Phase ' + f.round + ' / 3' : 'Boss')
    }
    const rival = f.target
    this.enemy.hidden = !!boss || !rival || rival.hp <= 0 || rival.boss
    if (rival && !this.enemy.hidden) {
      set(this.opponent, CREW[rival.skin].name)
      fill(this.guard, rival.hp / rival.max)
    }
    if (this.chain !== f.combo) {
      this.chain = f.combo
      this.combo.hidden = f.combo < 2
      if (!this.combo.hidden) {
        set(this.count, String(f.combo))
        set(this.rank, rankFor(f.combo))
        set(this.tag, f.lastHit ? MOVES[f.lastHit].style + ' / ' + f.label : '')
        this.combo.classList.remove('impact')
        void this.combo.offsetHeight
        this.combo.classList.add('impact')
      }
    }
  }
}
