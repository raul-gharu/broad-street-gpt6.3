// End-to-end check: production entry, actual keyboard/touch events, no world edits.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const url = new URL(process.argv[2] ?? 'http://127.0.0.1:4173/')
const output = process.env.QA_DIR ?? 'output/browser'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium', headless: true })
const errors = []
const embedded = process.env.EMBED === '1'
const enter = async (page, url) => {
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  page.on('requestfailed', (r) => {
    if (!['net::ERR_ABORTED'].includes(r.failure()?.errorText)) errors.push([r.url(), r.failure()])
  })
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => document.querySelector('main')?.dataset.view === 'title')
  await page.evaluate(() => document.fonts.ready)
}
const snap = async (p) => JSON.parse(await p.evaluate(() => window.render_game_to_text()))
const advance = async (p, n) => p.evaluate((n) => window.advanceTime((n * 1000) / 60), n)
const mode = (p, k) =>
  p.waitForFunction((k) => document.querySelector('main').dataset.view === k, k, { timeout: 6000 })
const shot = async (p, name) => {
  if (name === 'game-over' || name.startsWith('result-')) {
    const ok = await p.locator('.result-illustration').evaluate(async (el) => {
      const src = getComputedStyle(el).backgroundImage.split('url("')[1].split('")')[0]
      const image = new Image()
      image.src = src
      await image.decode()
      return (
        image.naturalWidth === 960 &&
        image.naturalHeight === (el.parentElement.classList.contains('sunrise') ? 405 : 270)
      )
    })
    assert(ok, 'closing illustration did not decode')
  }
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
  await p.screenshot({ path: output + '/' + name + '.png', animations: 'disabled' })
}
async function fit(page, selectors) {
  const clipped = await page.evaluate(
    (q) =>
      q.flatMap((selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect()
        if (
          rect.width < 1 ||
          rect.height < 1 ||
          rect.left < -1 ||
          rect.top < -1 ||
          rect.right > innerWidth + 1 ||
          rect.bottom > innerHeight + 1
        )
          return [[selector, rect.toJSON()]]
        return []
      }),
    selectors
  )
  assert.deepEqual(clipped, [])
}
const size = async (p, w, h) => {
  await p.setViewportSize({ width: w, height: h })
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
}
async function real() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const p = await ctx.newPage()
  await enter(p, url)
  await fit(p, ['#start', '#wordmark', '#home', '#sound'])
  await shot(p, 'title')
  await p.keyboard.press('ArrowDown')
  await p.keyboard.press('Enter')
  await mode(p, 'stages')
  assert.equal(await p.locator('.stage-tile:disabled').count(), 5)
  await shot(p, 'select')
  await p.keyboard.press('Escape')
  await p.click('[data-choice="help"]')
  await shot(p, 'guide')
  await p.click('#back')
  await p.click('[data-choice="settings"]')
  await p.click('[data-choice="shake"]')
  await p.click('[data-choice="flash"]')
  await p.click('[data-choice="dialogue"]')
  assert.equal((await snap(p)).dialogue, false)
  await p.click('[data-choice="dialogue"]')
  assert.equal((await snap(p)).dialogue, true)
  for (const id of ['music', 'effects']) {
    const slider = p.locator('#' + id),
      before = await slider.inputValue()
    await slider.press('ArrowLeft')
    assert.notEqual(await slider.inputValue(), before)
    await slider.press('ArrowRight')
    assert.equal(await slider.inputValue(), before)
  }
  await p.click('[data-choice="mute"]')
  assert((await snap(p)).mute)
  await shot(p, 'settings')
  await p.keyboard.press('m')
  await p.click('#back')
  await p.bringToFront()
  await p.click('#full')
  await p.waitForSelector('#full[aria-pressed=true]', { timeout: 4000 })
  const native = await p.evaluate(() => !!document.fullscreenElement)
  if (embedded) assert.equal(native, false)
  console.log('Display toggle:', native ? 'native fullscreen' : 'expanded viewport')
  await p.click('#start')
  await mode(p, 'fighting')
  await p.click('#fight-full')
  await p.waitForSelector('#fight-full[aria-pressed=false]', { timeout: 4000 })
  assert.equal(await p.evaluate(() => !!document.fullscreenElement), false)
  await p.waitForFunction(() => JSON.parse(window.render_game_to_text()).tick > 2)
  const before = await snap(p)
  await p.keyboard.down('ArrowRight')
  await p.waitForFunction((x) => JSON.parse(window.render_game_to_text()).player.x > x + 116, before.player.x)
  await p.keyboard.up('ArrowRight')
  await p.keyboard.down('j')
  await p.waitForFunction(() => JSON.parse(window.render_game_to_text()).hits >= 3, null, { timeout: 5500 })
  await p.keyboard.up('j')
  console.log(
    'Live clock: movement, sound, strikes',
    before.player.x,
    (await snap(p)).sound,
    (await snap(p)).hits
  )
  await p.keyboard.press('p')
  await mode(p, 'paused')
  const frozen = await snap(p)
  await shot(p, 'pause')
  await p.click('[data-choice=guide]')
  await mode(p, 'paused-help')
  await p.click('#back')
  await mode(p, 'paused')
  await p.keyboard.press('j')
  assert.equal((await snap(p)).tick, frozen.tick)
  await p.click('[data-choice="resume"]')
  await p.waitForFunction((t) => JSON.parse(window.render_game_to_text()).tick > t, frozen.tick)
  await p.keyboard.press('Escape')
  await p.click('[data-choice="restart"]')
  assert.equal((await snap(p)).score, 0)
  await p.keyboard.press('Escape')
  await p.click('[data-choice="quit"]')
  await mode(p, 'title')
  assert.equal((await p.textContent('#start')).trim(), 'Continue')
  await p.reload()
  await mode(p, 'title')
  assert.equal((await p.textContent('#start')).trim(), embedded ? 'Start game' : 'Continue')
  await p.click('#start')
  await mode(p, 'fighting')
  const sample = await p.evaluate(async () => {
    const begin = performance.now()
    let n = 0
    while (performance.now() - begin < 2300) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      n++
    }
    return {
      hz: Math.round((n * 1000) / (performance.now() - begin)),
      logicalTicks: JSON.parse(window.render_game_to_text()).tick,
    }
  })
  console.log('Real time sample in headless Chromium:', sample)
  await ctx.close()
}
async function mobile() {
  const ctx = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  })
  const p = await ctx.newPage()
  const manual = new URL(url)
  manual.searchParams.set('clock', 'manual')
  await enter(p, manual)
  await fit(p, ['#wordmark', '#start', '#home', '#sound'])
  await shot(p, 'phone-home')
  await p.tap('#start')
  await mode(p, 'fighting')
  await advance(p, 1)
  await fit(p, ['canvas', '#touch', '#stick', '#playerhud', '#in-game-tools', '[data-hit=heavy]'])
  const cdp = await ctx.newCDPSession(p)
  const centre = async (s) => {
    const r = await p.locator(s).boundingBox()
    return { x: r.x + r.width * 0.5, y: r.y + r.height * 0.5 }
  }
  const drag = async (type, points) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, i) => ({ ...p, id: i })) })
  const stick = await centre('#stick'),
    right = { x: stick.x + 40, y: stick.y }
  await drag('touchStart', [stick])
  await drag('touchMove', [right])
  await advance(p, 52)
  assert((await snap(p)).player.x > 425)
  await drag('touchStart', [right, await centre('[data-hit="light"]')])
  await advance(p, 63)
  await drag('touchEnd', [])
  const act = await snap(p)
  assert(act.hits > 1, 'expected sustained touchscreen attack')
  await shot(p, 'phone-combo')
  const viewportScale = () => p.evaluate(() => window.visualViewport.scale)
  const startScale = await viewportScale()
  for (let i = 0; i < 9; i++) await p.tap('[data-hit="light"]')
  await drag('touchStart', [
    { x: 148, y: 359 },
    { x: 234, y: 359 },
  ])
  for (let i = 1; i <= 5; i++)
    await drag('touchMove', [
      { x: 148 - 22 * i, y: 359 },
      { x: 234 + 22 * i, y: 359 },
    ])
  await drag('touchEnd', [])
  assert.equal(await viewportScale(), startScale)
  console.log('Zoom after rapid taps and two-finger spread:', await viewportScale())
  await p.tap('#pause-button')
  await mode(p, 'paused')
  await fit(p, ['.panel', '#back'])
  await shot(p, 'phone-paused')
  await p.tap('[data-choice="restart"]')
  await mode(p, 'fighting')
  await p.tap('[data-hit=jump]')
  await advance(p, 7)
  await p.tap('[data-hit=heavy]')
  await advance(p, 4)
  assert.equal((await snap(p)).player.move, 'flying')
  await size(p, 844, 390)
  await advance(p, 50)
  await p.tap('[data-hit=dodge]')
  await advance(p, 5)
  assert.equal((await snap(p)).player.phase, 'dash')
  await advance(p, 65)
  await fit(p, ['canvas', '#controls', '#stick', '#playerhud', '#pause-button'])
  await shot(p, 'phone-wide')
  await p.tap('#touch-switch')
  assert.equal((await snap(p)).touch, false)
  await p.tap('#touch-switch')
  assert.equal((await snap(p)).touch, true)
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [740, 360],
    [768, 1024],
    [1024, 768],
    [932, 430],
    [844, 390],
  ]) {
    await size(p, width, height)
    await fit(p, [
      '#playerhud',
      '#in-game-tools',
      '#controls',
      '#stick',
      '#district',
      'canvas',
      '#fight-full',
    ])
    const overlap = await p.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect()
      const touching = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      return [
        ['#playerhud', '#in-game-tools'],
        ['#playerhud', '#district'],
        ['#controls', '#stick'],
        ['#controls', 'canvas'],
        ['#stick', 'canvas'],
        ['#in-game-tools', '#district'],
      ].filter(([a, b]) => touching(rect(a), rect(b)))
    })
    assert.deepEqual(overlap, [], width + 'x' + height + ' ' + JSON.stringify(overlap))
  }
  console.log('Touch: movement, multitouch combo, restart, jump kick, dash, toggle and rotation passed')
  await ctx.close()
}
async function campaign() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const p = await ctx.newPage()
  const manual = new URL(url)
  manual.searchParams.set('clock', 'manual')
  await enter(p, manual)
  await p.click('#start')
  await mode(p, 'fighting')
  const seen = new Set(),
    moves = new Set(),
    hp = [],
    points = []
  const capture = async (name) => {
    if (!seen.has(name)) {
      seen.add(name)
      await shot(p, name)
    }
  }
  const ks = new Set()
  const buttons = async (want) => {
    for (const k of ks)
      if (!want.includes(k)) {
        await p.keyboard.up(k)
        ks.delete(k)
      }
    for (const k of want)
      if (!ks.has(k)) {
        await p.keyboard.down(k)
        ks.add(k)
      }
  }
  for (let s = 0; s < 6; s++) {
    const stages = new Set(),
      tiers = new Set()
    let gun = false,
      focus = false,
      chief = false,
      iteration = 0,
      stageInputs = 0
    let prevStage = -1,
      dialogue = false
    const phases = new Set()
    while (iteration++ < 1550) {
      const v = await snap(p)
      if (v.mode === 'dialogue') {
        assert.equal(dialogue, false)
        dialogue = true
        await buttons([])
        await p.locator('#line-face').evaluate((el) => el.decode())
        await fit(p, ['#line-face', '#line-name', '#line-words', '#skip-lines', '#next-line'])
        await capture('talk-' + s)
        await advance(p, 90)
        assert.equal((await snap(p)).tick, v.tick)
        if (s === 3 || s === 4) {
          const [w, h] = s === 3 ? [375, 812] : [844, 390]
          await size(p, w, h)
          await fit(p, ['#line-face', '#line-name', '#line-words', '#skip-lines', '#next-line'])
          await capture('talk-mobile-' + s)
          await size(p, 1280, 720)
        }
        if (s === 0) await p.keyboard.press('Escape')
        else {
          await p.click('#next-line')
          assert.notEqual((await snap(p)).line, v.line)
          if (s === 5) {
            await capture('voss-confession')
            await p.keyboard.press('Enter')
            await p.keyboard.press('Enter')
          } else await p.click('#skip-lines')
        }
        await mode(p, 'fighting')
        continue
      }
      if (v.mode !== 'fighting') break
      assert.equal(v.stage, s)
      const h = v.player
      if (iteration === 1) assert.equal(v.tier, 0)
      if (v.player.last) moves.add(v.player.last)
      if (v.player.last === 'shot' || v.player.last === 'execute') gun = true
      stages.add(v.area)
      tiers.add(v.tier)
      const want = []
      const target = v.foes
        .filter((e) => e.hp > 0 && !['down', 'rise'].includes(e.phase))
        .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]
      if (prevStage !== v.area) {
        console.log('Stage', s + 1, 'zone', v.area + 1, 'hp', h.hp, 'tick', v.tick)
        prevStage = v.area
      }
      if (v.foes.some((e) => e.boss)) {
        chief = true
        phases.add(v.round)
        if (s === 5 && v.round > 1) await capture('final-phase-' + v.round)
      }
      if (v.focusTime > 0) focus = true
      if (v.go) {
        want.push('ArrowRight')
        if (Math.abs(h.y - 410) > 13) want.push(h.y < 410 ? 'ArrowDown' : 'ArrowUp')
      } else if (target) {
        const dx = target.x - h.x,
          dy = target.y - h.y
        if (Math.abs(dy) > 13) want.push(dy < 0 ? 'ArrowUp' : 'ArrowDown')
        if (v.focus >= 100) await p.keyboard.press('e')
        if (!v.ammo && Math.abs(dx) > 85) want.push(dx < 0 ? 'ArrowLeft' : 'ArrowRight')
        if (Math.abs(dy) <= 38 && (v.ammo || Math.abs(dx) <= 122))
          want.push(v.ammo ? 'l' : v.hits % 8 < 3 ? 'j' : 'k')
      }
      if (v.tier === 3 && s === 0) await capture('tier-three')
      if (v.focusTime > 0 && v.focusTime < 376 && s === 0) await capture('focus')
      if (v.area === 0 && v.tick > 107) await capture('enter-' + s)
      if (
        v.area === 2 &&
        v.ammo &&
        ((s === 3 && v.wave === 1) || v.foes.some((e) => e.intent === 'aim' && e.phase === 'tell'))
      )
        await capture('fire-' + s)
      if (s === 5 && v.area >= 3 && v.area <= 4) await capture('stretch-' + v.area)
      if (v.foes.some((e) => e.boss && e.phase === 'tell' && e.age > 9)) await capture('boss-' + s)
      if (v.go && v.area === 0 && s === 0) await capture('go')
      await buttons(want)
      stageInputs++
      await advance(p, 8)
    }
    await buttons([])
    const end = await snap(p)
    await capture('result-' + s)
    console.log(
      'Stage result',
      s,
      end.mode,
      'hp',
      end.player.hp,
      'score',
      end.score,
      'hits',
      end.hits,
      'props',
      end.broken,
      'tiers',
      [...tiers],
      { gun, chief, focus, stageInputs }
    )
    assert.equal(end.mode, 'clear', JSON.stringify(end))
    assert.equal(stages.size, s === 5 ? 6 : 4)
    assert(dialogue)
    if (s === 5) assert.deepEqual([...phases], [1, 2, 3])
    assert(tiers.has(0) && tiers.has(3) && focus && gun && chief)
    hp.push(end.player.hp)
    points.push(end.score)
    if (s < 5) {
      await p.click('[data-choice=next]')
      await mode(p, 'fighting')
      assert.equal((await snap(p)).tier, 0)
    }
  }
  const res = await snap(p)
  assert(res.highScore >= points[5])
  assert.equal(res.stageUnlocked, 5)
  await p.click('[data-choice="quit"]')
  await atHomeAndVerify(p)
  await p.click('[data-choice=stage5]')
  await mode(p, 'fighting')
  for (let i = 0; i < 70 && (await snap(p)).mode === 'fighting'; i++) await advance(p, 89)
  await mode(p, 'defeat')
  await capture('game-over')
  await p.click('[data-choice=checkpoint]')
  await advance(p, 4)
  assert.equal((await snap(p)).player.hp, 160)
  console.log('Campaign, unlocks, KO and retry passed.', { moves: [...moves], hp, points })
  await ctx.close()
}
async function atHomeAndVerify(p) {
  await mode(p, 'title')
  if (!embedded) await p.reload()
  await mode(p, 'title')
  await p.click('[data-choice=stages]')
  assert.equal(await p.locator('.stage-tile:disabled').count(), 0)
  await shot(p, 'all-open')
}
try {
  if (!process.env.ONLY || process.env.ONLY === 'real') await real()
  if (!process.env.ONLY || process.env.ONLY === 'mobile') await mobile()
  if (!process.env.ONLY || process.env.ONLY === 'campaign') await campaign()
} finally {
  await browser.close()
  if (errors.length) console.warn('Page errors', errors)
}
assert.deepEqual(errors, [])
console.log('No unhandled page errors, failed HTTP responses, or missing resources.')
