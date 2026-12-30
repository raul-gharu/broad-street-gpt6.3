import type { Key, Input } from '../rules/combat.ts'

const MAP: Record<string, Key> = {
  KeyJ: 'light',
  KeyZ: 'light',
  KeyK: 'heavy',
  KeyX: 'heavy',
  KeyL: 'fire',
  KeyC: 'fire',
  Space: 'jump',
  ShiftLeft: 'dodge',
  ShiftRight: 'dodge',
  KeyE: 'focus',
  KeyQ: 'focus',
}
const DIRECTIONS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
export const padButtons: Key[] = ['jump', 'dodge', 'light', 'heavy', 'focus', 'fire']
type Pair = { x: number; y: number }
export function deadzone({ x, y }: Pair): Pair {
  const length = Math.hypot(x, y)
  if (length <= 0.16) return { x: 0, y: 0 }
  const f = Math.min(1, (length - 0.16) / 0.76) / length
  return { x: x * f, y: y * f }
}

/** Keyboard, multitouch and gamepad feed a single intent queue. */
export class Controls {
  enabled = false
  private queue: Key[] = []
  private keys = new Set<string>()
  private stick = { x: 0, y: 0 }
  private finger: number | null = null
  private pointers = new Map<number, Key>()
  private buttons: boolean[] = []
  private stop = new AbortController()
  private stickOrigin: Pair = { x: 0, y: 0 }
  private radius = 1
  private handle = document.querySelector<HTMLElement>('#stick i')!
  private board = document.querySelector<HTMLElement>('#touch')!
  constructor(private onPause: () => void) {
    const options = { signal: this.stop.signal }
    window.addEventListener(
      'keydown',
      (ev) => {
        if (!this.enabled || ev.ctrlKey || ev.altKey || ev.metaKey) return
        const name = ev.code
        if (!DIRECTIONS.includes(name) && !MAP[name]) return
        ev.preventDefault()
        if (!this.keys.has(name) && !ev.repeat && MAP[name]) this.queue.push(MAP[name])
        if (!ev.repeat) this.keys.add(name)
      },
      options
    )
    window.addEventListener('keyup', (ev) => this.keys.delete(ev.code), options)
    window.addEventListener('blur', () => this.flush(), options)
    document.addEventListener('visibilitychange', () => this.flush(), options)
    const stick = this.handle.parentElement!
    const move = (e: PointerEvent) => {
      if (e.pointerId !== this.finger) return
      const x = (e.clientX - this.stickOrigin.x) / this.radius,
        y = (e.clientY - this.stickOrigin.y) / this.radius
      const n = Math.max(1, Math.hypot(x, y))
      this.stick = deadzone({ x, y })
      this.handle.style.transform =
        'translate(' + (x * this.radius) / n + 'px,' + (y * this.radius) / n + 'px)'
    }
    stick.addEventListener(
      'pointerdown',
      (e) => {
        if (this.finger !== null || !this.enabled) return
        e.preventDefault()
        this.finger = e.pointerId
        const r = stick.getBoundingClientRect()
        this.stickOrigin = { x: r.x + r.width / 2, y: r.y + r.height / 2 }
        this.radius = r.width * 0.32
        stick.setPointerCapture(e.pointerId)
        move(e)
      },
      options
    )
    stick.addEventListener('pointermove', move, options)
    const release = (e: PointerEvent) => {
      if (e.pointerId === this.finger) this.resetStick()
      this.pointers.delete(e.pointerId)
      ;(e.currentTarget as HTMLElement).classList.remove('held')
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      stick.addEventListener(type, release, options)
    this.board.querySelectorAll<HTMLButtonElement>('[data-hit]').forEach((b) => {
      const k = b.dataset.hit as Key
      b.addEventListener(
        'pointerdown',
        (e) => {
          e.preventDefault()
          if (!this.enabled) return
          b.setPointerCapture(e.pointerId)
          b.classList.add('held')
          this.pointers.set(e.pointerId, k)
          this.queue.push(k)
        },
        options
      )
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
        b.addEventListener(type, release, options)
    })
    this.board.addEventListener('contextmenu', (e) => e.preventDefault(), options)
  }
  private resetStick() {
    this.finger = null
    this.stick = { x: 0, y: 0 }
    this.handle.style.transform = ''
  }
  flush() {
    this.queue = []
    this.keys.clear()
    this.pointers.clear()
    this.resetStick()
    this.board.querySelectorAll('.held').forEach((btn) => btn.classList.remove('held'))
  }
  disconnect() {
    this.stop.abort()
    this.flush()
  }
  sample(): Input {
    const down = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b))
    let x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
    let y = down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp')
    if (this.finger !== null) {
      x = this.stick.x
      y = this.stick.y
    }
    const held = [...this.pointers.values()]
    for (const k of this.keys) if (MAP[k]) held.push(MAP[k])
    let pad: Gamepad | null = null
    try {
      pad = navigator.getGamepads?.()[0]
    } catch {
      /* disabled in some embeds */
    }
    if (pad) {
      const buttons = pad.buttons.map((b) => b.pressed)
      const stick = deadzone({ x: pad.axes[0] || 0, y: pad.axes[1] || 0 })
      x = x || stick.x || +!!buttons[15] - +!!buttons[14]
      y = y || stick.y || +!!buttons[13] - +!!buttons[12]
      for (const [index, action] of padButtons.entries())
        if (buttons[index]) {
          if (!this.buttons[index]) this.queue.push(action)
          held.push(action)
        }
      if (buttons[9] && !this.buttons[9]) this.onPause()
      this.buttons = buttons
    }
    const pressed = this.queue
    this.queue = []
    return { x, y, held, pressed }
  }
}
