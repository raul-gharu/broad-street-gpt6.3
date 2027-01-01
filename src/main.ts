import './ui.css'
import './game.css'
import './first-light.css'
import Phaser from 'phaser'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpFromLine,
  ChevronsRight,
  Crosshair,
  Footprints,
  HandFist,
  LockKeyhole,
  Maximize,
  Minimize,
  Pause,
  Smartphone,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
  createElement,
} from 'lucide'
import { W, H, DISTRICTS, LAST } from './rules/districts'
import { script } from './rules/script'
import { Reading } from './view/reading'
import { guardGestures, nativeFull, supportsFull, toggleNative, watchDisplay } from './view/display'
import { Fight, type Cue } from './rules/fight'
import { loadProfile, save, type Checkpoint } from './rules/profile'
import { Controls } from './engine/control'
import { Score } from './engine/score'
import { LoadArt, Street, type Presentation } from './view/street'
import { locations } from './view/backdrop'
import { Hud, el, six } from './view/hud'

const icons = {
  volume: Volume2,
  muted: VolumeX,
  expand: Maximize,
  shrink: Minimize,
  touch: Smartphone,
  pause: Pause,
  fist: HandFist,
  heavy: Footprints,
  jump: ArrowUpFromLine,
  dash: Wind,
  bolt: Zap,
  target: Crosshair,
  next: ChevronsRight,
  up: ArrowUp,
  down: ArrowDown,
  close: X,
  cup: Trophy,
  locked: LockKeyhole,
}
const icon = (root: HTMLElement, key: keyof typeof icons) => {
  root.replaceChildren(createElement(icons[key], { 'aria-hidden': 'true', focusable: 'false' }))
}
document
  .querySelectorAll<HTMLElement>('[data-icon]')
  .forEach((n) => icon(n, n.dataset.icon as keyof typeof icons))
const ui = el('#cabinet'),
  screen = el('#fight'),
  overlay = el('#sheet'),
  sheet = el('#content'),
  home = el('#home')
const profile = loadProfile(),
  audio = new Score(profile),
  reading = new Reading(),
  controls = new Controls(pause)
const clock = new URLSearchParams(location.search).get('clock') === 'manual'
type Screen =
  | 'loading'
  | 'title'
  | 'stages'
  | 'settings'
  | 'help'
  | 'fighting'
  | 'dialogue'
  | 'paused'
  | 'paused-help'
  | 'clear'
  | 'defeat'
let state: Screen = 'loading',
  fight: Fight | undefined,
  hud: Hud | undefined
let choices: HTMLElement[] = [],
  choice = 0,
  restoreChoice = 0,
  locked = false
let frames = 0,
  lastRate = performance.now()
const media = matchMedia('(pointer: coarse)')
const touchOn = () =>
  profile.touch === 'On' || (profile.touch === 'Auto' && (media.matches || navigator.maxTouchPoints > 0))
const soundButton = el<HTMLButtonElement>('#sound'),
  fullButtons = [el<HTMLButtonElement>('#full'), el<HTMLButtonElement>('#fight-full')]
const selectedLabel = () => (profile.checkpoint ? 'Continue' : 'Start game')

function buttons() {
  soundButton.title = profile.mute ? 'Unmute sound (M)' : 'Mute sound (M)'
  soundButton.setAttribute('aria-label', soundButton.title.split(' (')[0])
  icon(soundButton, profile.mute ? 'muted' : 'volume')
  const expanded = ui.classList.contains('expanded'),
    current = nativeFull() || expanded
  const label = expanded
    ? 'Restore view'
    : current
      ? 'Exit full screen'
      : supportsFull()
        ? 'Full screen'
        : 'Expand view'
  for (const button of fullButtons) {
    button.title = label + ' (F)'
    button.setAttribute('aria-label', label)
    button.setAttribute('aria-pressed', String(current))
    icon(button, current ? 'shrink' : 'expand')
  }
  el('#best').textContent = six(profile.best)
  el('#start').textContent = selectedLabel()
}
function adapt() {
  const touch = touchOn()
  screen.classList.toggle('touch', touch)
  el('#touch').hidden = !touch || state !== 'fighting'
  el('#touch-switch').classList.toggle('on', touch)
  el('#touch-switch').setAttribute('aria-pressed', String(touch))
  document.body.dataset.input = touch ? 'touch' : 'keys'
}
function changeTouch() {
  profile.touch = touchOn() ? 'Off' : 'On'
  controls.flush()
  adapt()
  save(profile)
}
function mute() {
  audio.unlock()
  profile.mute = !profile.mute
  audio.volume()
  buttons()
  save(profile)
  const row = el('[data-choice=mute] b')
  if (row) row.textContent = profile.mute ? 'Muted' : 'On'
}
let displayTimer = 0
async function full() {
  const note = el('#display-message')
  note.hidden = true
  window.clearTimeout(displayTimer)
  if (ui.classList.contains('expanded')) ui.classList.remove('expanded')
  else if (!(await toggleNative()) && !nativeFull()) {
    ui.classList.add('expanded')
    note.textContent =
      import.meta.env.MODE === 'embedded'
        ? 'Expanded view. Full screen is available in the standalone game.'
        : 'Expanded view. For a full-screen launch, add the game to your Home Screen.'
    note.hidden = false
    displayTimer = window.setTimeout(() => (note.hidden = true), 3550)
  }
  controls.flush()
  buttons()
  adapt()
}
watchDisplay(() => {
  buttons()
  adapt()
})
guardGestures(screen, () => state === 'fighting')
media.addEventListener('change', adapt)
soundButton.onclick = mute
fullButtons.forEach((button) => (button.onclick = full))
el('#touch-switch').onclick = changeTouch
el('#pause-button').onclick = () => pause()
el('#back').onclick = back
const embers = el('#embers')
for (let i = 0; i < 38; i++) {
  const ember = document.createElement('i')
  ember.style.cssText =
    'left:' +
    ((i * 37.67) % 98) +
    '%;top:' +
    (40 + ((i * 17.33) % 78)) +
    '%;height:' +
    ((i % 3) + 1) +
    'px;width:' +
    ((i % 8) + 2) +
    'px;animation-delay:-' +
    ((i * 3.746) % 8) +
    's;animation-duration:' +
    (4 + (i % 5)) +
    's'
  embers.append(ember)
}
function select(n: number, keyboard = false) {
  if (!choices.length) return
  choice = (n + choices.length) % choices.length
  for (const [j, item] of choices.entries()) item.classList.toggle('chosen', j === choice)
  if (keyboard) choices[choice].focus({ preventScroll: false })
}
function watchChoices(section: HTMLElement, at = 0) {
  choices = Array.from(section.querySelectorAll<HTMLElement>('[data-choice]:not(:disabled),input'))
  choices.forEach((c, n) => {
    c.onpointermove = (e) => {
      if (e.pointerType === 'mouse' && choice !== n && (e.movementX || e.movementY)) {
        select(n)
        audio.blip()
      }
    }
    c.onfocus = () => select(n)
    if (c.tagName === 'BUTTON')
      c.onclick = () => {
        select(n)
        execute(c.dataset.choice!)
      }
  })
  select(at)
}
function show(next: Screen) {
  ;(document.activeElement as HTMLElement)?.blur()
  state = next
  ui.dataset.view = state
  const play = state === 'fighting',
    talk = state === 'dialogue',
    paused = state === 'paused' || state === 'paused-help'
  const result = state === 'defeat' || state === 'clear',
    menu = state === 'title' || state === 'loading'
  el('#poster').hidden = play || paused || result || talk
  el('#topline').hidden = play || paused || talk
  el('#title').hidden = !menu
  home.hidden = state !== 'title'
  el('#load').hidden = state !== 'loading'
  screen.style.visibility = play || paused || talk ? 'visible' : 'hidden'
  screen.inert = !play
  overlay.hidden = menu || play || result || talk
  el('#results').hidden = !result
  el('#hints').hidden = play || paused || talk || next === 'loading' || state === 'help'
  el('#escape').hidden = menu
  choices = []
  choice = 0
  controls.flush()
  controls.enabled = play
  adapt()
  buttons()
  if (state === 'title') watchChoices(home, restoreChoice)
}
function list(rows: [string, string, string?][]) {
  return (
    '<div class="list">' +
    rows
      .map(
        ([k, label, sub]) =>
          '<button data-choice="' + k + '">' + label + (sub ? '<b>' + sub + '</b>' : '') + '</button>'
      )
      .join('') +
    '</div>'
  )
}
function panel(key: Screen, heading: string, inner: string, at = 0) {
  show(key)
  el('#heading').textContent = heading
  sheet.innerHTML = inner
  overlay.querySelector('.panel')!.scrollTop = 0
  sheet
    .querySelectorAll<HTMLElement>('[data-icon]')
    .forEach((n) => icon(n, n.dataset.icon as keyof typeof icons))
  watchChoices(sheet, at)
  if (!choices.length) el('#back').focus({ preventScroll: true })
}
function stages() {
  panel(
    'stages',
    'Stage select',
    '<div class="list stages">' +
      DISTRICTS.map((d, i) => {
        const open = i <= profile.unlocked
        return (
          '<button class="stage-tile" data-choice="stage' +
          i +
          '" ' +
          (open ? '' : 'disabled') +
          '><img src="./assets/world/' +
          locations[i] +
          '-preview.png" alt=""><span><b>0' +
          (i + 1) +
          ' &nbsp; / &nbsp; ' +
          (open ? d.time : 'Locked') +
          '</b>' +
          d.name +
          '</span><span data-icon="' +
          (open ? 'next' : 'locked') +
          '"></span></button>'
        )
      }).join('') +
      '</div><small>Finish a stage to unlock the next one. Select Handsworth Park to start a new run.</small>',
    profile.unlocked
  )
}
function help() {
  const fromGame = state === 'paused'
  const layout = [
    ['Move', 'WASD / Arrows'],
    ['Light', 'J / Z'],
    ['Heavy', 'K / X'],
    ['Shoot', 'L / C'],
    ['Jump', 'Space'],
    ['Dash', 'Shift'],
    ['Focus', 'E / Q'],
    ['Pause', 'P / Esc'],
  ]
  panel(
    fromGame ? 'paused-help' : 'help',
    'How to play',
    '<div class="guide"><dl>' +
      layout
        .map(([label, value]) => '<div><dt>' + label + '</dt><dd><kbd>' + value + '</kbd></dd></div>')
        .join('') +
      '</dl><p><b>Line up at the feet.</b> Move up or down to match a fighter’s lane. Tap or hold Light and Heavy to chain strikes. Clear a wave, then follow GO.</p>' +
      '<p><b>Get close.</b> Back + Heavy throws a rival. Jump then attack for a flying kick. Dash through a warning or jump over a ground slam.</p>' +
      '<p><b>Build Focus</b> with hits. Activate it at 100% for extra speed and damage. Smash props for health or cash. Walk past the pistol for limited ammo, then shoot up close for a finisher.</p>' +
      '<p><b>Touch:</b> steer with the left stick and use the six buttons on the right. Tap the corners icon or press F for full screen. Use the phone icon or T to switch layouts.</p>' +
      '<p><b>Dialogue:</b> press Enter or tap Next to advance. Esc skips the scene. Turn dialogue off in Options for an uninterrupted run.</p></div>'
  )
}
function options(at = 0) {
  const row = (key: 'music' | 'effects', text: string) =>
    '<div class="option"><label for="' +
    key +
    '">' +
    text +
    '</label><input type="range" id="' +
    key +
    '" min="0" max="100" step="5" value="' +
    profile[key] +
    '"><output for="' +
    key +
    '">' +
    profile[key] +
    '%</output></div>'
  panel(
    'settings',
    'Options',
    '<div class="list"><button data-choice="mute">Sound<b>' +
      (profile.mute ? 'Muted' : 'On') +
      '</b></button>' +
      row('music', 'Music') +
      row('effects', 'Effects') +
      '<button data-choice="touch">Touch controls<b>' +
      profile.touch +
      '</b></button>' +
      '<button data-choice="shake">Reduce shake<b>' +
      (profile.shake ? 'Off' : 'On') +
      '</b></button>' +
      '<button data-choice="flash">Reduce flashing<b>' +
      (profile.flashing ? 'Off' : 'On') +
      '</b></button><button data-choice="dialogue">Dialogue<b>' +
      (profile.dialogue ? 'On' : 'Off') +
      '</b></button></div>',
    at
  )
  for (const key of ['music', 'effects'] as const) {
    const slider = el<HTMLInputElement>('#' + key)
    slider.oninput = () => {
      profile[key] = +slider.value
      audio.unlock()
      audio.volume()
      slider.nextElementSibling!.textContent = slider.value + '%'
      save(profile)
    }
    slider.onchange = () => audio.blip()
  }
}
function pause(at = 0) {
  if (!fight || !['fighting', 'paused', 'paused-help'].includes(state)) return
  if (state === 'fighting') audio.pause(true)
  panel(
    'paused',
    'Paused',
    list([
      ['resume', 'Resume'],
      ['checkpoint', 'Retry checkpoint'],
      ['restart', 'Restart stage'],
      ['guide', 'How to play'],
      ['mute', 'Sound', profile.mute ? 'Muted' : 'On'],
      ['shake', 'Reduce shake', profile.shake ? 'Off' : 'On'],
      ['flash', 'Reduce flashing', profile.flashing ? 'Off' : 'On'],
      ['quit', 'Title screen'],
    ]),
    at
  )
}
function resume() {
  audio.unlock()
  audio.pause(false)
  show('fighting')
}
function back() {
  if (state === 'paused') resume()
  else if (state === 'paused-help') pause(3)
  else if (state === 'fighting') pause()
  else if (state !== 'loading' && state !== 'title') leave()
}
function leave() {
  if (fight) game.scene.stop('street')
  fight = undefined
  hud = undefined
  audio.stop()
  audio.pause(false)
  show('title')
}
function start(stage: number, saved?: Checkpoint) {
  if (locked || !DISTRICTS[stage] || stage > profile.unlocked) return
  locked = true
  const start = saved ?? { stage, area: 0, bestChain: 0, score: 0 }
  const fresh = new Fight(start)
  fight = fresh
  hud = new Hud(fresh, profile.dialogue)
  restoreChoice = 0
  audio.unlock()
  audio.start(stage)
  profile.checkpoint = { ...start }
  save(profile)
  show('fighting')
  if (game.scene.isActive('street')) game.scene.stop('street')
  game.scene.start('street', { fight: fresh })
  game.events.once('poststep', () => {
    locked = false
  })
}
function execute(k: string) {
  audio.unlock()
  audio.blip(true)
  if (state === 'title') restoreChoice = choice
  if (/^stage\d+$/.test(k)) return start(Number(k.slice(5)))
  switch (k) {
    case 'start':
      start(profile.checkpoint?.stage ?? 0, profile.checkpoint ?? undefined)
      return
    case 'stages':
      stages()
      return
    case 'help':
    case 'guide':
      help()
      return
    case 'settings':
      options()
      return
    case 'mute':
      mute()
      return
    case 'touch':
      profile.touch = profile.touch === 'Auto' ? 'On' : profile.touch === 'On' ? 'Off' : 'Auto'
      break
    case 'shake':
      profile.shake = !profile.shake
      break
    case 'flash':
      profile.flashing = !profile.flashing
      break
    case 'dialogue':
      profile.dialogue = !profile.dialogue
      break
    case 'resume':
      resume()
      return
    case 'checkpoint':
      if (fight) start(fight.stage, fight.lastCheck)
      return
    case 'restart':
      if (fight) start(fight.stage)
      return
    case 'next':
      if (profile.checkpoint) start(profile.checkpoint.stage, profile.checkpoint)
      return
    case 'again':
      start(0)
      return
    case 'quit':
      leave()
      return
  }
  save(profile)
  if (state === 'paused') pause(choice)
  else options(choice)
}
function signal(c: Cue) {
  audio.fxCue(c)
  if (!fight) return
  if (c.kind === 'boss' && fight.tick > 0 && state === 'fighting' && profile.dialogue) {
    const f = fight
    show('dialogue')
    reading.open(f.district.boss, f.district.places[f.finalZone], () => {
      if (fight !== f || state !== 'dialogue') return
      show('fighting')
      if (document.hidden && !clock) pause()
    })
  }
  if (c.kind === 'round') hud?.banner(fight, c.label, 'Voss  /  Phase ' + c.power + ' of 3', 49)
  if (c.kind === 'checkpoint') {
    profile.checkpoint = { ...fight.lastCheck }
    profile.best = Math.max(profile.best, fight.score)
    save(profile)
  }
  if (c.kind === 'collect' && c.label.startsWith('Sidearm'))
    hud?.banner(fight, 'Sidearm', c.label.slice(8) + ' rounds', 42)
}
function results(f: Fight) {
  const lost = f.mode === 'defeat',
    last = f.stage === LAST
  profile.best = Math.max(f.score, profile.best)
  if (!lost && !last) {
    profile.unlocked = Math.max(profile.unlocked, f.stage + 1)
    profile.checkpoint = { stage: f.stage + 1, area: 0, bestChain: f.bestChain, score: f.score }
  } else if (!lost) {
    profile.checkpoint = null
    profile.wins++
  }
  save(profile)
  show(lost ? 'defeat' : 'clear')
  const art = new URL(
    './assets/ui/' + (lost ? 'defeat' : last ? 'dawn' : 'victory') + '.png',
    document.baseURI
  )
  el('#results').classList.toggle('sunrise', last && !lost)
  el('#outro').textContent = !lost && profile.dialogue ? script[f.district.boss].after : ''
  el('#results .result-illustration').style.setProperty('--finish', 'url("' + art.href + '")')
  el('#results .overline').textContent = '0' + (f.stage + 1) + '  /  ' + f.district.name
  el('#results h2').textContent = lost ? 'Down for the count' : last ? 'City cleared' : 'Stage clear'
  el('#earned').textContent = six(f.score)
  el('#chain').textContent = f.bestChain + ' hits'
  const nav = el('#finish')
  nav.innerHTML =
    (lost
      ? '<button data-choice="checkpoint">Retry checkpoint</button>'
      : last
        ? '<button data-choice="again">Play again</button>'
        : '<button data-choice="next">Next stage</button>') +
    '<button data-choice="quit">Title screen</button>'
  watchChoices(nav)
}
function onKey(ev: KeyboardEvent) {
  if (ev.metaKey || ev.altKey || ev.ctrlKey || state === 'loading') return
  if (state === 'dialogue') {
    if (['Escape', 'Enter', 'Space', 'KeyJ', 'KeyK', 'KeyZ', 'KeyX'].includes(ev.code)) {
      ev.preventDefault()
      if (!ev.repeat) {
        if (ev.code === 'Escape' || document.activeElement === el('#skip-lines')) reading.finish()
        else reading.advance()
      }
    }
    return
  }
  if (!ev.repeat && ['KeyF', 'KeyM', 'Escape', 'KeyP', 'KeyT'].includes(ev.code)) {
    ev.preventDefault()
    if (ev.code === 'KeyF') full()
    if (ev.code === 'KeyM') mute()
    if (ev.code === 'KeyT' && state === 'fighting') changeTouch()
    if (ev.code === 'Escape') {
      if (ui.classList.contains('expanded')) void full()
      else back()
    }
    if (ev.code === 'KeyP' && ['fighting', 'paused'].includes(state)) back()
    return
  }
  if (state === 'fighting') return
  if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(ev.code) && choices.length) {
    ev.preventDefault()
    select(choice + (['ArrowUp', 'KeyW'].includes(ev.code) ? -1 : 1), true)
    audio.blip()
    return
  }
  if (['Enter', 'NumpadEnter', 'Space'].includes(ev.code)) {
    if (ev.repeat) {
      ev.preventDefault()
      return
    }
    const focused = document.activeElement
    if (focused instanceof HTMLButtonElement && !choices.includes(focused)) return
    ev.preventDefault()
    if (!choices.length) {
      back()
      return
    }
    const item = choices[choice]
    if (item.tagName === 'INPUT') item.focus()
    else item.click()
  }
}
window.addEventListener('keydown', onKey)
window.addEventListener('blur', () => {
  if (state === 'fighting' && !clock) pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'fighting' && !clock) pause()
})
const hooks: Presentation = {
  controls,
  profile,
  loading: (n) => {
    el('#load i').style.width = n * 100 + '%'
  },
  fail: () => {
    el('#load span').textContent = 'Artwork did not load. Tap to retry.'
    el('#load').onclick = () => location.reload()
  },
  ready: () => show('title'),
  signal,
  renderHud: (f) => hud?.render(f),
  finish: results,
}
const street = new Street(hooks)
show('loading')
const game = new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'phaser',
  width: W,
  height: H,
  backgroundColor: '#081321',
  banner: false,
  pixelArt: true,
  roundPixels: true,
  audio: { noAudio: true },
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  loader: { imageLoadType: 'HTMLImageElement', crossOrigin: 'anonymous', maxParallelDownloads: 7 },
  fps: { target: 60, smoothStep: false },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [new LoadArt(hooks), street],
})
const observer = new ResizeObserver(() => {
  if (game.scale?.parent) game.scale.refresh()
})
observer.observe(el('#stage'))
const fps = el('#fps')
fps.hidden = !new URLSearchParams(location.search).has('fps')
let padBefore: boolean[] = []
game.events.on('poststep', () => {
  frames++
  const now = performance.now()
  if (now - lastRate > 1000) {
    fps.textContent = Math.round((1000 * frames) / (now - lastRate)) + ' FPS'
    frames = 0
    lastRate = now
  }
  let pad: Gamepad | null = null
  try {
    pad = navigator.getGamepads?.()[0]
  } catch {
    return
  }
  if (!pad) return
  const hits = pad.buttons.map((v) => v.pressed)
  if (state !== 'fighting' && state !== 'loading') {
    const pressed = (n: number) => hits[n] && !padBefore[n]
    if (state === 'dialogue') {
      if (pressed(1) || pressed(9)) reading.finish()
      else if (pressed(0)) reading.advance()
      padBefore = hits
      return
    }
    if (pressed(12)) select(choice - 1, true)
    if (pressed(13)) select(choice + 1, true)
    if (pressed(0) || pressed(9)) choices[choice]?.click()
    if (pressed(1)) back()
  }
  padBefore = hits
})
Object.assign(window, {
  render_game_to_text: () =>
    JSON.stringify({
      ...(fight?.snapshot() ?? {}),
      mode: state,
      choice: choices[choice]?.textContent?.trim(),
      stageUnlocked: profile.unlocked,
      highScore: profile.best,
      touch: touchOn(),
      sound: audio.state,
      mute: profile.mute,
      dialogue: profile.dialogue,
      line: state === 'dialogue' ? el('#line-words').textContent : undefined,
      checkpoint: profile.checkpoint?.area,
    }),
  advanceTime: (ms: number) => {
    if (state === 'fighting') street.stepClock(ms)
  },
})
