import { CREW, type Boss } from '../rules/districts'
import { script } from '../rules/script'
import { el } from './hud'

/** Short portrait exchanges are outside the simulation. No attacks, cooldowns
 * or queued taps can advance until the card is dismissed. */
export class Reading {
  private gate: Boss = 'ox'
  private row = 0
  private timer = 0
  private ended?: () => void
  private panel = el('#exchange')
  constructor() {
    el('#next-line').onclick = () => this.advance()
    el('#skip-lines').onclick = () => this.finish()
  }
  open(gate: Boss, label: string, end: () => void) {
    this.row = 0
    this.gate = gate
    this.panel.hidden = false
    this.ended = end
    el('#line-place').textContent = label
    this.render()
  }
  private render() {
    const lines = script[this.gate].lines
    const [who, words] = lines[this.row]
    el<HTMLImageElement>('#line-face').src = './assets/cards/' + who + '.png'
    el('#line-name').textContent = who === 'kade' ? 'Kade' : who === 'ria' ? 'Ria • On air' : CREW[who].name
    el('#line-words').textContent = words
    el('#line-count').textContent = this.row + 1 + ' / ' + lines.length
    el('#line-verb').textContent = this.row === lines.length - 1 ? 'Fight' : 'Next'
    this.panel.dataset.who = who
    const duration = Math.max(2850, 900 + words.length * 54)
    this.panel.style.setProperty('--stay', duration + 'ms')
    const line = el('#speech')
    line.classList.remove('cut-in')
    void line.offsetWidth
    line.classList.add('cut-in')
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(() => this.advance(), duration)
  }
  advance() {
    if (!this.ended) return
    if (++this.row >= script[this.gate].lines.length) this.finish()
    else this.render()
  }
  finish() {
    window.clearTimeout(this.timer)
    this.panel.hidden = true
    const resume = this.ended
    this.ended = undefined
    resume?.()
  }
}
